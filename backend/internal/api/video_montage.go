package api

// ---- Video montaj: bir nechta klip/rasm + mavzu → AI ssenariy → o'zbekcha ovoz (edge-tts) → ffmpeg bilan BITTA mp4 ----
//
// Quvur Data365 Studio'ning video rejissyoridan olingan (Studio: _work/deploy/video-director):
//   - sahna uzunligi = ovoz + 0.3 s, shablon minimumidan qisqa emas (lib/compose.mjs planTimeline, PAD, MIN);
//   - ovozlar parallel, keshdan qayta ishlatiladi (live/director.mjs produce → voiceOf, pool 4);
//   - klip bitta o'lchamga keltiriladi: scale + pad + fps 30 + oxirgi kadrni ushlab turish (live/live-browser.mjs framesToClip);
//   - ovozlar sahna boshiga adelay bilan qo'yiladi, amix normalize=0, apad, ikki o'tishli loudnorm -16 LUFS,
//     AAC 192k 48 kHz, +faststart (lib/mux.mjs mixNarration / normalize / mux);
//   - tayyor faylni tekshirish: o'lcham, uzunlik, ovoz bor-yo'qligi (live/director.mjs gateOf).
// HyperFrames (Chrome'da HTML render) o'rniga sarlavha va subtitrlar Go'da PNG qilib chiziladi va ffmpeg overlay bilan qo'yiladi:
// Docker'da Chrome kerak bo'lmaydi va ffmpeg'ning drawtext filtri bo'lmasa ham ishlaydi.

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"math"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"golang.org/x/image/font"
	"golang.org/x/image/font/gofont/gobold"
	"golang.org/x/image/font/gofont/goregular"
	"golang.org/x/image/font/opentype"
	"golang.org/x/image/math/fixed"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

const (
	montPad        = 0.3  // compose.mjs PAD: ovozdan keyingi kichik tanaffus
	montCardMin    = 2.6  // compose.mjs MIN.title
	montClipMin    = 3.0  // compose.mjs MIN['dashboard-capture']
	montClipMax    = 30.0 // bitta klipdan ko'pi bilan shuncha soniya olinadi
	montFade       = 0.25 // har sahna boshida va oxirida yumshoq o'tish
	montMaxFrames  = 8
	montMaxSeconds = 180.0 // Studio egasi: video uzog'i bilan 3 daqiqa
	montTargetLUFS = -16
	montDailyLimit = 4 // AI Studiya hujjatlari: kuniga 4 ta video
	montSayMax     = 400
	montTitleMax   = 80
)

var montageVoices = map[string]string{"ayol": "uz-UZ-MadinaNeural", "erkak": "uz-UZ-SardorNeural",
	"uz-UZ-MadinaNeural": "uz-UZ-MadinaNeural", "uz-UZ-SardorNeural": "uz-UZ-SardorNeural"}

type montageFrame struct {
	Media string `json:"media"` // "/uploads/x.mp4" | "/uploads/x.png" | "" (sarlavha kartochkasi)
	Title string `json:"title"`
	Say   string `json:"say"`
}

type montageRequest struct {
	Title     string         `json:"title"`
	Voice     string         `json:"voice"`  // ayol | erkak | "" (ovozsiz) yoki to'liq nom
	Format    string         `json:"format"` // "9:16" (Shorts) | "16:9" (Videolar)
	Captions  bool           `json:"captions"`
	KeepSound bool           `json:"keep_sound"` // klipning o'z ovozi pastroq ovozda qoladi
	Frames    []montageFrame `json:"frames"`
}

type montageJob struct {
	ID          string  `json:"id"`
	Title       string  `json:"title"`
	Format      string  `json:"format"`
	Status      string  `json:"status"` // queued | voicing | rendering | joining | checking | done | failed
	Step        int     `json:"step"`
	Total       int     `json:"total"`
	Error       string  `json:"error,omitempty"`
	VideoURL    string  `json:"video_url,omitempty"`
	PosterURL   string  `json:"poster_url,omitempty"`
	DurationSec float64 `json:"duration_sec,omitempty"`
	CreatedAt   string  `json:"created_at"`
	FinishedAt  string  `json:"finished_at,omitempty"`
	userID      string
	day         string
	req         montageRequest
}

// montageStore: ishlar xotirada (server qayta ishga tushsa, yarim qolgan ish yo'qoladi, tayyor fayllar /uploads da qoladi).
type montageStore struct {
	mu   sync.Mutex
	jobs map[string]*montageJob
	sem  chan struct{} // ffmpeg og'ir: bir vaqtda bitta montaj
}

var montages = &montageStore{jobs: map[string]*montageJob{}, sem: make(chan struct{}, 1)}

func (m *montageStore) snapshot(j *montageJob) montageJob {
	m.mu.Lock()
	defer m.mu.Unlock()
	c := *j
	c.req = montageRequest{}
	return c
}

func (m *montageStore) set(j *montageJob, f func(j *montageJob)) {
	m.mu.Lock()
	f(j)
	m.mu.Unlock()
}

// ---- HTTP ----

func (s *Server) aiMontageList(w http.ResponseWriter, r *http.Request) {
	uid := viewerID(r)
	today := time.Now().UTC().Format("2006-01-02")
	montages.mu.Lock()
	var mine []montageJob
	used := 0
	for _, j := range montages.jobs {
		if j.userID != uid {
			continue
		}
		if j.day == today && j.Status != "failed" {
			used++
		}
		c := *j
		c.req = montageRequest{}
		mine = append(mine, c)
	}
	montages.mu.Unlock()
	sort.Slice(mine, func(a, b int) bool { return mine[a].CreatedAt > mine[b].CreatedAt })
	if len(mine) > 10 {
		mine = mine[:10]
	}
	if mine == nil {
		mine = []montageJob{}
	}
	writeJSON(w, 200, map[string]any{"limit": montDailyLimit, "used": used, "jobs": mine})
}

func (s *Server) aiMontageGet(w http.ResponseWriter, r *http.Request) {
	montages.mu.Lock()
	j := montages.jobs[r.PathValue("id")]
	montages.mu.Unlock()
	if j == nil || j.userID != viewerID(r) {
		writeErr(w, 404, "not_found", "Montaj topilmadi")
		return
	}
	writeJSON(w, 200, montages.snapshot(j))
}

var uploadRef = regexp.MustCompile(`^/uploads/([A-Za-z0-9][A-Za-z0-9._-]{0,120})$`)

var montVideoExt = map[string]bool{".mp4": true, ".webm": true, ".mov": true}
var montImageExt = map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true}

// mediaPath faqat shu serverning /uploads fayllarini qabul qiladi (tashqi havola yo'q: Studio media-fetch qoidasi kabi yopiq).
func (s *Server) mediaPath(ref string) (string, bool, error) {
	m := uploadRef.FindStringSubmatch(ref)
	if m == nil || strings.Contains(m[1], "..") {
		return "", false, errors.New("media faqat /uploads/... fayli bo'lishi kerak")
	}
	ext := strings.ToLower(filepath.Ext(m[1]))
	if !montVideoExt[ext] && !montImageExt[ext] {
		return "", false, errors.New("media turi: mp4, webm, mov, jpg, png yoki webp")
	}
	p := filepath.Join(s.cfg.UploadDir, m[1])
	if st, err := os.Stat(p); err != nil || st.IsDir() || st.Size() == 0 {
		return "", false, errors.New("fayl topilmadi: " + ref)
	}
	return p, montVideoExt[ext], nil
}

func (s *Server) checkMontage(in *montageRequest) error {
	in.Title = strings.TrimSpace(in.Title)
	if in.Title == "" || utf8.RuneCountInString(in.Title) > 150 {
		return errors.New("Video nomi kerak (150 belgigacha)")
	}
	if in.Format == "" {
		in.Format = "9:16"
	}
	if in.Format != "9:16" && in.Format != "16:9" {
		return errors.New("format: 9:16 yoki 16:9")
	}
	if in.Voice != "" && montageVoices[in.Voice] == "" {
		return errors.New("ovoz: ayol yoki erkak")
	}
	if len(in.Frames) == 0 || len(in.Frames) > montMaxFrames {
		return fmt.Errorf("kadrlar soni 1–%d bo'lsin", montMaxFrames)
	}
	media := 0
	for i := range in.Frames {
		f := &in.Frames[i]
		f.Title, f.Say, f.Media = strings.TrimSpace(f.Title), strings.TrimSpace(f.Say), strings.TrimSpace(f.Media)
		if utf8.RuneCountInString(f.Title) > montTitleMax {
			return fmt.Errorf("%d-kadr: sarlavha %d belgigacha", i+1, montTitleMax)
		}
		if utf8.RuneCountInString(f.Say) > montSayMax {
			return fmt.Errorf("%d-kadr: matn %d belgigacha", i+1, montSayMax)
		}
		if f.Media == "" {
			if f.Title == "" && f.Say == "" {
				return fmt.Errorf("%d-kadr bo'sh: klip, sarlavha yoki matn kerak", i+1)
			}
			continue
		}
		if _, _, err := s.mediaPath(f.Media); err != nil {
			return fmt.Errorf("%d-kadr: %s", i+1, err.Error())
		}
		media++
	}
	if media == 0 {
		return errors.New("Kamida bitta klip yoki rasm qo'shing")
	}
	return nil
}

func (s *Server) aiMontageStart(w http.ResponseWriter, r *http.Request) {
	uid := viewerID(r)
	if s.roleOf(uid) == "student" {
		writeErr(w, 403, "forbidden", "Video montaj o'qituvchilar uchun")
		return
	}
	var in montageRequest
	if !decode(w, r, &in) {
		return
	}
	if err := s.checkMontage(&in); err != nil {
		writeErr(w, 422, "validation", err.Error())
		return
	}
	if _, err := exec.LookPath(ffmpegBin()); err != nil {
		writeErr(w, 503, "ffmpeg_off", "Serverda ffmpeg o'rnatilmagan")
		return
	}
	if in.Voice != "" && edgeTTSBin() == "" {
		writeErr(w, 503, "tts_off", "Ovoz dasturi (edge-tts) o'rnatilmagan: ovozsiz tanlang")
		return
	}
	today := time.Now().UTC().Format("2006-01-02")
	montages.mu.Lock()
	used := 0
	for _, j := range montages.jobs {
		if j.userID != uid {
			continue
		}
		if j.Status != "done" && j.Status != "failed" {
			montages.mu.Unlock()
			writeErr(w, 409, "busy", "Oldingi video hali tayyorlanmoqda")
			return
		}
		if j.day == today && j.Status != "failed" {
			used++
		}
	}
	if used >= montDailyLimit {
		montages.mu.Unlock()
		writeErr(w, 429, "limit", "Bugungi limit tugadi — ertaga yangilanadi")
		return
	}
	j := &montageJob{ID: db.NewID("mt"), Title: in.Title, Format: in.Format, Status: "queued", CreatedAt: now(),
		userID: uid, day: today, req: in, Total: len(in.Frames)}
	montages.jobs[j.ID] = j
	montages.mu.Unlock()
	go s.runMontage(j)
	writeJSON(w, 202, montages.snapshot(j))
}

// ---- AI ssenariy (S8): har kadrga sarlavha va ovoz matni + post matni ----

type montageScriptRequest struct {
	Title    string `json:"title"`
	Audience string `json:"audience"` // o'quvchilar | ota-onalar
	Goal     string `json:"goal"`     // darsni sotish | reklama | foydali maslahat
	Seconds  int    `json:"seconds"`  // 15 | 30 | 60
	Frames   []struct {
		Kind    string  `json:"kind"` // video | image | card
		Name    string  `json:"name"`
		Seconds float64 `json:"seconds"`
	} `json:"frames"`
}

type montageScript struct {
	PostText string         `json:"post_text"`
	Hashtags []string       `json:"hashtags"`
	Frames   []montageFrame `json:"frames"`
}

func (s *Server) aiMontageScript(w http.ResponseWriter, r *http.Request) {
	var in montageScriptRequest
	if !decode(w, r, &in) {
		return
	}
	in.Title = strings.TrimSpace(in.Title)
	if in.Title == "" || utf8.RuneCountInString(in.Title) > 150 || len(in.Frames) == 0 || len(in.Frames) > montMaxFrames {
		writeErr(w, 400, "bad_request", fmt.Sprintf("Dars nomi va 1–%d kadr kerak", montMaxFrames))
		return
	}
	if in.Seconds <= 0 {
		in.Seconds = 30
	}
	key, model, ok := aiKey(w)
	if !ok {
		return
	}
	str := map[string]any{"type": "STRING"}
	frame := map[string]any{"type": "OBJECT", "properties": map[string]any{"title": str, "say": str}, "required": []string{"title", "say"}}
	schema := map[string]any{"type": "OBJECT", "properties": map[string]any{
		"post_text": str, "hashtags": map[string]any{"type": "ARRAY", "items": str},
		"frames": map[string]any{"type": "ARRAY", "items": frame},
	}, "required": []string{"post_text", "hashtags", "frames"}}
	var b strings.Builder
	fmt.Fprintf(&b, "Dars: %q. Kimga: %s. Maqsad: %s. Video jami %d soniya.\n", in.Title, nz(in.Audience, "o'quvchilar"), nz(in.Goal, "darsni sotish"), in.Seconds)
	fmt.Fprintf(&b, "O'qituvchi %d ta kadr tayyorladi, shu tartibda:\n", len(in.Frames))
	for i, f := range in.Frames {
		fmt.Fprintf(&b, "%d) %s", i+1, nz(f.Kind, "video"))
		if f.Name != "" {
			fmt.Fprintf(&b, " — %q", f.Name)
		}
		if f.Seconds > 0 {
			fmt.Fprintf(&b, ", %.0f s", f.Seconds)
		}
		b.WriteString("\n")
	}
	fmt.Fprintf(&b, "Har kadr uchun: title — ekranda yoziladigan 2–6 so'zli sarlavha; say — ovozda aytiladigan 1–2 gap (kadr uzunligiga mos, 6–22 so'z). "+
		"frames massivida aynan %d ta element bo'lsin. Birinchi gap e'tiborni tortsin (hook). Oxirgi kadr chaqiriq bilan tugasin. "+
		"post_text — ijtimoiy tarmoq uchun 2–3 gaplik post matni. hashtags — 4–6 ta heshteg (# belgisi bilan). "+
		"O'zbek lotinida yoz, o' va g' ni to'g'ri yoz, bilmagan faktni to'qima.", len(in.Frames))
	ctx, cancel := context.WithTimeout(r.Context(), 60*time.Second)
	defer cancel()
	var lastErr error
	for attempt := 0; attempt < 2; attempt++ {
		var out montageScript
		if err := geminiJSON(ctx, key, model, b.String(), schema, &out); err != nil {
			lastErr = err
			continue
		}
		if len(out.Frames) != len(in.Frames) {
			lastErr = fmt.Errorf("kadrlar soni mos emas (%d/%d)", len(out.Frames), len(in.Frames))
			continue
		}
		for i := range out.Frames {
			out.Frames[i].Title = clip(strings.TrimSpace(out.Frames[i].Title), montTitleMax)
			out.Frames[i].Say = clip(strings.TrimSpace(strings.ReplaceAll(out.Frames[i].Say, "$", "")), montSayMax)
		}
		if out.Hashtags == nil {
			out.Hashtags = []string{}
		}
		writeJSON(w, 200, out)
		return
	}
	writeErr(w, 502, "ai_failed", "AI ssenariy yoza olmadi: "+lastErr.Error())
}

func nz(s, def string) string {
	if strings.TrimSpace(s) == "" {
		return def
	}
	return strings.TrimSpace(s)
}

func clip(s string, max int) string {
	if utf8.RuneCountInString(s) <= max {
		return s
	}
	return string([]rune(s)[:max])
}

// ---- Quvur ----

func ffmpegBin() string {
	if b := os.Getenv("FFMPEG_BIN"); b != "" {
		return b
	}
	return "ffmpeg"
}

func ffprobeBin() string {
	if b := os.Getenv("FFPROBE_BIN"); b != "" {
		return b
	}
	return "ffprobe"
}

func ff(ctx context.Context, args ...string) (string, error) {
	cmd := exec.CommandContext(ctx, ffmpegBin(), append([]string{"-hide_banner", "-nostdin", "-y"}, args...)...)
	var errb bytes.Buffer
	cmd.Stderr = &errb
	err := cmd.Run()
	if err != nil {
		e := errb.String()
		if len(e) > 600 {
			e = e[len(e)-600:]
		}
		return errb.String(), fmt.Errorf("ffmpeg: %v: %s", err, e)
	}
	return errb.String(), nil
}

type mediaInfo struct {
	Seconds  float64
	HasAudio bool
	HasVideo bool
	Width    int
	Height   int
}

func probeMedia(ctx context.Context, file string) (mediaInfo, error) {
	out, err := exec.CommandContext(ctx, ffprobeBin(), "-v", "error", "-show_entries",
		"stream=codec_type,width,height:format=duration", "-of", "json", file).Output()
	if err != nil {
		return mediaInfo{}, fmt.Errorf("ffprobe: %w", err)
	}
	var j struct {
		Streams []struct {
			CodecType string `json:"codec_type"`
			Width     int    `json:"width"`
			Height    int    `json:"height"`
		} `json:"streams"`
		Format struct {
			Duration string `json:"duration"`
		} `json:"format"`
	}
	if err := json.Unmarshal(out, &j); err != nil {
		return mediaInfo{}, err
	}
	var m mediaInfo
	m.Seconds, _ = strconv.ParseFloat(j.Format.Duration, 64)
	for _, st := range j.Streams {
		switch st.CodecType {
		case "audio":
			m.HasAudio = true
		case "video":
			if !m.HasVideo {
				m.HasVideo, m.Width, m.Height = true, st.Width, st.Height
			}
		}
	}
	return m, nil
}

// ttsFile aiTTS bilan bir xil keshdan foydalanadi (UPLOAD_DIR/tts/<sha>.mp3).
func (s *Server) ttsFile(ctx context.Context, voice, text string) (string, error) {
	sum := sha256.Sum256([]byte(voice + "\x00" + text))
	dir := filepath.Join(s.cfg.UploadDir, "tts")
	file := filepath.Join(dir, hex.EncodeToString(sum[:16])+".mp3")
	if st, err := os.Stat(file); err == nil && st.Size() > 0 {
		return file, nil
	}
	bin := edgeTTSBin()
	if bin == "" {
		return "", errors.New("edge-tts o'rnatilmagan")
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	var err error
	for attempt := 0; attempt < 2; attempt++ { // tarmoq uzilsa bir marta qayta urinadi
		tmp := fmt.Sprintf("%s.%d.tmp.mp3", file, time.Now().UnixNano())
		c, cancel := context.WithTimeout(ctx, 45*time.Second)
		err = runEdgeTTS(c, bin, voice, text, tmp)
		cancel()
		if err == nil {
			if st, e := os.Stat(tmp); e != nil || st.Size() == 0 {
				err = errors.New("ovoz bo'sh chiqdi")
			}
		}
		if err == nil {
			return file, os.Rename(tmp, file)
		}
		_ = os.Remove(tmp)
	}
	return "", err
}

type montSeg struct {
	Index    int
	Frame    montageFrame
	File     string // media fayli ("" = kartochka)
	IsVideo  bool
	Info     mediaInfo
	Voice    string
	VoiceSec float64
	Start    float64
	Dur      float64
}

// planMontage — compose.mjs planTimeline: uzunlik = max(ovoz + PAD, minimum); klip o'z uzunligini (30 s gacha) o'ynaydi,
// ovoz klipdan uzun bo'lsa oxirgi kadr ushlab turiladi. Kadrlar 1/30 s ga yaxlitlanadi.
func planMontage(segs []montSeg) (float64, error) {
	t := 0.0
	for i := range segs {
		sg := &segs[i]
		need := sg.VoiceSec
		if need > 0 {
			need += montPad
		}
		d := math.Max(need, montCardMin)
		if sg.File != "" {
			if sg.IsVideo {
				d = math.Max(need, math.Max(math.Min(sg.Info.Seconds, montClipMax), montClipMin))
			} else {
				d = math.Max(need, montClipMin)
			}
		}
		d = math.Ceil(d*30-1e-6) / 30
		sg.Start, sg.Dur = t, d
		t += d
	}
	if t > montMaxSeconds+1e-6 {
		return t, fmt.Errorf("video %.0f s chiqyapti, ko'pi bilan %.0f s", t, montMaxSeconds)
	}
	return t, nil
}

func (s *Server) runMontage(j *montageJob) {
	fail := func(msg string) {
		montages.set(j, func(j *montageJob) { j.Status, j.Error, j.FinishedAt = "failed", msg, now() })
	}
	montages.sem <- struct{}{}
	defer func() { <-montages.sem }()
	defer func() {
		if r := recover(); r != nil {
			fail(fmt.Sprintf("ichki xato: %v", r))
		}
	}()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Minute)
	defer cancel()
	if err := s.montage(ctx, j); err != nil {
		fail(err.Error())
	}
}

func (s *Server) montage(ctx context.Context, j *montageJob) error {
	in := j.req
	W, H := 720, 1280
	if in.Format == "16:9" {
		W, H = 1280, 720
	}
	work := filepath.Join(s.cfg.UploadDir, "montage", j.ID)
	if err := os.MkdirAll(work, 0o755); err != nil {
		return err
	}
	segs := make([]montSeg, len(in.Frames))
	for i, f := range in.Frames {
		segs[i] = montSeg{Index: i, Frame: f}
		if f.Media != "" {
			p, isVideo, err := s.mediaPath(f.Media)
			if err != nil {
				return fmt.Errorf("%d-kadr: %w", i+1, err)
			}
			info, err := probeMedia(ctx, p)
			if err != nil || (isVideo && (!info.HasVideo || info.Seconds <= 0)) {
				return fmt.Errorf("%d-kadr: video o'qilmadi", i+1)
			}
			segs[i].File, segs[i].IsVideo, segs[i].Info = p, isVideo, info
		}
	}

	// 1) ovoz: parallel (Studio pool 4 → bu yerda 3), keshdan
	montages.set(j, func(j *montageJob) { j.Status, j.Step, j.Total = "voicing", 0, len(segs) })
	if voice := montageVoices[in.Voice]; voice != "" {
		var wg sync.WaitGroup
		var mu sync.Mutex
		var firstErr error
		lim := make(chan struct{}, 3)
		done := 0
		for i := range segs {
			if segs[i].Frame.Say == "" {
				continue
			}
			wg.Add(1)
			go func(sg *montSeg) {
				defer wg.Done()
				lim <- struct{}{}
				defer func() { <-lim }()
				f, err := s.ttsFile(ctx, voice, speakable(sg.Frame.Say))
				var info mediaInfo
				if err == nil {
					info, err = probeMedia(ctx, f)
				}
				mu.Lock()
				defer mu.Unlock()
				if err != nil {
					if firstErr == nil {
						firstErr = fmt.Errorf("%d-kadr ovozi yaratilmadi: %v", sg.Index+1, err)
					}
					return
				}
				sg.Voice, sg.VoiceSec = f, info.Seconds
				done++
				n := done
				montages.set(j, func(j *montageJob) { j.Step = n })
			}(&segs[i])
		}
		wg.Wait()
		if firstErr != nil {
			return firstErr
		}
	}
	total, err := planMontage(segs)
	if err != nil {
		return err
	}

	// 2) har kadr: bir xil o'lcham, 30 fps, sarlavha + subtitr PNG overlay, yumshoq o'tish
	montages.set(j, func(j *montageJob) { j.Status, j.Step, j.Total = "rendering", 0, len(segs) })
	var list strings.Builder
	for i := range segs {
		out := filepath.Join(work, fmt.Sprintf("seg%02d.mp4", i))
		if err := renderSegment(ctx, work, &segs[i], W, H, in); err != nil {
			return fmt.Errorf("%d-kadr: %w", i+1, err)
		}
		fmt.Fprintf(&list, "file '%s'\n", filepath.Base(out))
		n := i + 1
		montages.set(j, func(j *montageJob) { j.Step = n })
	}
	listFile := filepath.Join(work, "list.txt")
	if err := os.WriteFile(listFile, []byte(list.String()), 0o644); err != nil {
		return err
	}

	// 3) birlashtirish + ovoz aralashmasi (mux.mjs)
	montages.set(j, func(j *montageJob) { j.Status, j.Step, j.Total = "joining", 0, 1 })
	joined := filepath.Join(work, "joined.mp4")
	if _, err := ff(ctx, "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", joined); err != nil {
		return err
	}
	name := "montage-" + j.ID
	final := filepath.Join(s.cfg.UploadDir, name+".mp4")
	voiced := false
	for _, sg := range segs {
		if sg.Voice != "" {
			voiced = true
		}
	}
	if err := muxMontage(ctx, work, joined, segs, total, final, voiced || in.KeepSound); err != nil {
		return err
	}
	poster := filepath.Join(s.cfg.UploadDir, name+".jpg")
	if _, err := ff(ctx, "-ss", fmt.Sprintf("%.2f", math.Min(1.2, total/2)), "-i", final, "-frames:v", "1", "-q:v", "3", poster); err != nil {
		return err
	}

	// 4) tekshiruv (gateOf): o'lcham, uzunlik, ovoz eshitiladi
	montages.set(j, func(j *montageJob) { j.Status, j.Step, j.Total = "checking", 0, 1 })
	got, err := probeMedia(ctx, final)
	if err != nil {
		return err
	}
	if !got.HasVideo || !got.HasAudio || got.Width != W || got.Height != H || math.Abs(got.Seconds-total) > 0.8 {
		return fmt.Errorf("tekshiruv: %dx%d, %.1f s (kutilgan %dx%d, %.1f s)", got.Width, got.Height, got.Seconds, W, H, total)
	}
	if voiced {
		if mv := meanVolume(ctx, final); mv < -50 {
			return fmt.Errorf("tekshiruv: ovoz eshitilmayapti (%.0f dB)", mv)
		}
	}
	_ = os.RemoveAll(work) // shu ishning vaqtinchalik fayllari (Studio ham ish papkasini tozalaydi)
	montages.set(j, func(j *montageJob) {
		j.Status, j.Step, j.Total = "done", 1, 1
		j.VideoURL, j.PosterURL = "/uploads/"+name+".mp4", "/uploads/"+name+".jpg"
		j.DurationSec = math.Round(got.Seconds*10) / 10
		j.FinishedAt = now()
	})
	return nil
}

// speakable: edge-tts uchun matn (apostroflarni bir xillashtiradi).
func speakable(s string) string {
	return strings.NewReplacer("ʻ", "'", "ʼ", "'", "‘", "'", "’", "'", "`", "'").Replace(s)
}

func meanVolume(ctx context.Context, file string) float64 {
	e, _ := ff(ctx, "-i", file, "-af", "volumedetect", "-vn", "-f", "null", "-")
	m := regexp.MustCompile(`mean_volume: (-?[\d.]+) dB`).FindStringSubmatch(e)
	if m == nil {
		return -99
	}
	v, _ := strconv.ParseFloat(m[1], 64)
	return v
}

func renderSegment(ctx context.Context, work string, sg *montSeg, W, H int, in montageRequest) error {
	d := sg.Dur
	ds := fmt.Sprintf("%.4f", d)
	base := fmt.Sprintf("seg%02d", sg.Index)
	var args []string
	var chain []string
	inputs := 0
	bg := "0x1F5C55"
	switch {
	case sg.File == "":
		card := filepath.Join(work, base+"-card.png")
		if err := writePNG(card, drawCard(W, H, sg.Frame.Title, sg.Index == 0)); err != nil {
			return err
		}
		args = append(args, "-loop", "1", "-framerate", "30", "-t", ds, "-i", card)
		chain = append(chain, "[0:v]fps=30,format=rgba[b0]")
	case sg.IsVideo:
		args = append(args, "-t", ds, "-i", sg.File)
		// framesToClip: sig'dir, chetini to'ldir, 30 fps, oxirgi kadrni ushlab tur
		chain = append(chain, fmt.Sprintf("[0:v]scale=%d:%d:force_original_aspect_ratio=decrease,pad=%d:%d:(ow-iw)/2:(oh-ih)/2:color=%s,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=%s,trim=duration=%s,setpts=PTS-STARTPTS,format=rgba[b0]", W, H, W, H, bg, ds, ds))
	default:
		args = append(args, "-loop", "1", "-framerate", "30", "-t", ds, "-i", sg.File)
		// rasm: sekin yaqinlashish (Studio kamera harakatiga o'xshash, lekin oddiy)
		chain = append(chain, fmt.Sprintf("[0:v]scale=%d:%d:force_original_aspect_ratio=decrease,pad=%d:%d:(ow-iw)/2:(oh-ih)/2:color=%s,setsar=1,fps=30,format=rgba[b0]", W, H, W, H, bg))
	}
	inputs++
	last := "b0"
	addOverlay := func(img image.Image, from, to float64) error {
		p := filepath.Join(work, fmt.Sprintf("%s-ov%d.png", base, inputs))
		if err := writePNG(p, img); err != nil {
			return err
		}
		args = append(args, "-loop", "1", "-framerate", "30", "-t", ds, "-i", p)
		next := fmt.Sprintf("o%d", inputs)
		chain = append(chain, fmt.Sprintf("[%s][%d:v]overlay=0:0:enable='between(t,%.3f,%.3f)'[%s]", last, inputs, from, to, next))
		last = next
		inputs++
		return nil
	}
	if sg.File != "" && sg.Frame.Title != "" {
		if err := addOverlay(drawLowerThird(W, H, sg.Frame.Title), 0, d); err != nil {
			return err
		}
	}
	if in.Captions && sg.Frame.Say != "" {
		span := sg.VoiceSec
		if span <= 0 {
			span = d - montPad
		}
		for _, c := range captionChunks(sg.Frame.Say, span) {
			if err := addOverlay(drawCaption(W, H, c.Text), c.From, c.To); err != nil {
				return err
			}
		}
	}
	chain = append(chain, fmt.Sprintf("[%s]fade=t=in:st=0:d=%.2f,fade=t=out:st=%.4f:d=%.2f,format=yuv420p[v]", last, montFade, math.Max(0, d-montFade), montFade))
	// ovoz o'rni: klipning o'z ovozi (pastroq) yoki jimlik — hamma bo'lakda bir xil audio oqim bo'lsin
	aIdx := inputs
	if in.KeepSound && sg.IsVideo && sg.Info.HasAudio {
		chain = append(chain, fmt.Sprintf("[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=%s,apad,atrim=duration=%s[a]", keepVolume(sg), ds))
	} else {
		args = append(args, "-f", "lavfi", "-t", ds, "-i", "anullsrc=r=48000:cl=stereo")
		chain = append(chain, fmt.Sprintf("[%d:a]atrim=duration=%s[a]", aIdx, ds))
	}
	out := filepath.Join(work, base+".mp4")
	args = append(args, "-filter_complex", strings.Join(chain, ";"), "-map", "[v]", "-map", "[a]",
		"-t", ds, "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
		"-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", out)
	_, err := ff(ctx, args...)
	return err
}

// keepVolume: ovoz bor bo'lsa klip ovozi pastroq (ovozni bosmasin), yo'q bo'lsa to'liqroq.
func keepVolume(sg *montSeg) string {
	if sg.Voice != "" {
		return "0.25"
	}
	return "0.9"
}

// muxMontage — mux.mjs: ovozlar sahna boshiga, fon (klip ovozi) bilan amix, ikki o'tishli loudnorm, AAC 192k, +faststart.
func muxMontage(ctx context.Context, work, joined string, segs []montSeg, total float64, final string, audible bool) error {
	tot := fmt.Sprintf("%.4f", total)
	if !audible {
		_, err := ff(ctx, "-i", joined, "-map", "0:v:0", "-map", "0:a:0", "-c", "copy", "-map_metadata", "-1", "-movflags", "+faststart", final)
		return err
	}
	args := []string{"-i", joined}
	chains := []string{"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[bed]"}
	labels := []string{"[bed]"}
	n := 1
	for _, sg := range segs {
		if sg.Voice == "" {
			continue
		}
		ms := int(math.Round(sg.Start * 1000))
		args = append(args, "-i", sg.Voice)
		chains = append(chains, fmt.Sprintf("[%d:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=%d|%d[a%d]", n, ms, ms, n))
		labels = append(labels, fmt.Sprintf("[a%d]", n))
		n++
	}
	chains = append(chains, fmt.Sprintf("%samix=inputs=%d:normalize=0:duration=longest,apad=whole_dur=%s[m]", strings.Join(labels, ""), len(labels), tot))
	mix := filepath.Join(work, "mix.wav")
	if _, err := ff(ctx, append(args, "-filter_complex", strings.Join(chains, ";"), "-map", "[m]", "-t", tot, "-ar", "48000", "-ac", "2", mix)...); err != nil {
		return err
	}
	audio := mix
	af := fmt.Sprintf("loudnorm=I=%d:TP=-1.5:LRA=11", montTargetLUFS)
	if e, err := ff(ctx, "-i", mix, "-af", af+":print_format=json", "-f", "null", "-"); err == nil {
		if m := regexp.MustCompile(`\{[\s\S]*?"input_i"[\s\S]*?\}`).FindString(e); m != "" {
			var j map[string]string
			if json.Unmarshal([]byte(m), &j) == nil && !strings.Contains(j["input_i"], "inf") {
				lin := fmt.Sprintf("%s:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true",
					af, j["input_i"], j["input_tp"], j["input_lra"], j["input_thresh"], j["target_offset"])
				norm := filepath.Join(work, "norm.wav")
				if _, err := ff(ctx, "-i", mix, "-af", lin, "-ar", "48000", "-ac", "2", norm); err == nil {
					audio = norm
				}
			}
		}
	}
	_, err := ff(ctx, "-i", joined, "-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
		"-ar", "48000", "-ac", "2", "-sn", "-dn", "-map_metadata", "-1", "-t", tot, "-movflags", "+faststart", final)
	return err
}

// ---- Subtitr bo'laklari: matn uzunligiga qarab vaqt bo'linadi (Studio cps hisobiga o'xshash) ----

type capChunk struct {
	Text     string
	From, To float64
}

func captionChunks(text string, span float64) []capChunk {
	words := strings.Fields(text)
	if len(words) == 0 || span <= 0 {
		return nil
	}
	var parts []string
	for i := 0; i < len(words); {
		end := i + 6
		if end > len(words) {
			end = len(words)
		}
		if len(words)-end > 0 && len(words)-end < 3 { // oxirida 1–2 so'z yolg'iz qolmasin
			end = len(words)
		}
		parts = append(parts, strings.Join(words[i:end], " "))
		i = end
	}
	totalChars := 0
	for _, p := range parts {
		totalChars += utf8.RuneCountInString(p)
	}
	var out []capChunk
	t := 0.05
	for _, p := range parts {
		d := span * float64(utf8.RuneCountInString(p)) / float64(totalChars)
		out = append(out, capChunk{Text: p, From: t, To: t + d})
		t += d
	}
	return out
}

// ---- Matnli rasmlar (Go shriftlari, AI Studiya ranglari: yashil #1F5C55, bo'r-sariq #F2A541, qog'oz #FBF8F3) ----

var montFont struct {
	once      sync.Once
	reg, bold *opentype.Font
}

func montFace(bold bool, size float64) font.Face {
	montFont.once.Do(func() {
		montFont.reg, _ = opentype.Parse(goregular.TTF)
		montFont.bold, _ = opentype.Parse(gobold.TTF)
	})
	f := montFont.reg
	if bold {
		f = montFont.bold
	}
	face, _ := opentype.NewFace(f, &opentype.FaceOptions{Size: size, DPI: 72, Hinting: font.HintingFull})
	return face
}

var (
	colGreen = color.RGBA{0x1F, 0x5C, 0x55, 0xff}
	colDeep  = color.RGBA{0x17, 0x48, 0x42, 0xff}
	colChalk = color.RGBA{0xF2, 0xA5, 0x41, 0xff}
	colPaper = color.RGBA{0xFB, 0xF8, 0xF3, 0xff}
	colInk   = color.RGBA{0x1E, 0x1B, 0x16, 0xff}
)

// fitText shriftda yo'q belgilarni (masalan ʻ) oddiy apostrofga almashtiradi.
func fitText(face font.Face, s string) string {
	return strings.Map(func(r rune) rune {
		if _, ok := face.GlyphAdvance(r); !ok {
			if r == 'ʻ' || r == 'ʼ' || r == '‘' || r == '`' {
				return '\''
			}
			return '?'
		}
		return r
	}, s)
}

func wrapText(face font.Face, s string, maxW int) []string {
	var lines []string
	cur := ""
	for _, w := range strings.Fields(s) {
		try := w
		if cur != "" {
			try = cur + " " + w
		}
		if font.MeasureString(face, try).Ceil() > maxW && cur != "" {
			lines = append(lines, cur)
			cur = w
		} else {
			cur = try
		}
	}
	if cur != "" {
		lines = append(lines, cur)
	}
	return lines
}

func drawLines(img draw.Image, face font.Face, lines []string, cx, top, lineH int, col color.Color, center bool, left int) {
	d := &font.Drawer{Dst: img, Src: image.NewUniform(col), Face: face}
	asc := face.Metrics().Ascent.Ceil()
	for i, l := range lines {
		x := left
		if center {
			x = cx - font.MeasureString(face, l).Ceil()/2
		}
		d.Dot = fixed.P(x, top+asc+i*lineH)
		d.DrawString(l)
	}
}

func fillRect(img draw.Image, r image.Rectangle, c color.Color) {
	draw.Draw(img, r, image.NewUniform(c), image.Point{}, draw.Over)
}

// drawCard — sarlavha kartochkasi (kirish/xulosa kadri): yashil fon, bo'r-sariq chiziq, katta oq sarlavha.
func drawCard(W, H int, title string, first bool) image.Image {
	img := image.NewRGBA(image.Rect(0, 0, W, H))
	for y := 0; y < H; y++ { // yuqoridan pastga yengil gradient
		t := float64(y) / float64(H)
		c := color.RGBA{lerp(colGreen.R, colDeep.R, t), lerp(colGreen.G, colDeep.G, t), lerp(colGreen.B, colDeep.B, t), 0xff}
		fillRect(img, image.Rect(0, y, W, y+1), c)
	}
	short := W
	if H < short {
		short = H
	}
	size := float64(short) * 0.085
	face := montFace(true, size)
	title = fitText(face, title)
	lines := wrapText(face, title, W*8/10)
	if len(lines) > 4 {
		lines = lines[:4]
	}
	lineH := int(size * 1.22)
	block := len(lines) * lineH
	top := H/2 - block/2
	barW := short / 6
	fillRect(img, image.Rect(W/2-barW/2, top-int(size*0.9), W/2+barW/2, top-int(size*0.9)+short/90+3), colChalk)
	drawLines(img, face, lines, W/2, top, lineH, colPaper, true, 0)
	_ = first
	return img
}

func lerp(a, b uint8, t float64) uint8 { return uint8(float64(a) + (float64(b)-float64(a))*t) }

// drawLowerThird — klip ustidagi sarlavha: chap yuqorida qog'oz rangli plashka, chapida bo'r-sariq chiziq.
func drawLowerThird(W, H int, title string) image.Image {
	img := image.NewRGBA(image.Rect(0, 0, W, H))
	short := W
	if H < short {
		short = H
	}
	size := float64(short) * 0.048
	face := montFace(true, size)
	title = fitText(face, title)
	lines := wrapText(face, title, W*7/10)
	if len(lines) > 2 {
		lines = lines[:2]
	}
	lineH := int(size * 1.25)
	tw := 0
	for _, l := range lines {
		if w := font.MeasureString(face, l).Ceil(); w > tw {
			tw = w
		}
	}
	padX, padY := int(size*0.7), int(size*0.5)
	x0, y0 := short/22, short/18
	box := image.Rect(x0, y0, x0+tw+2*padX+8, y0+len(lines)*lineH+2*padY)
	fillRect(img, box, color.NRGBA{0xFB, 0xF8, 0xF3, 0xeb})
	fillRect(img, image.Rect(box.Min.X, box.Min.Y, box.Min.X+8, box.Max.Y), colChalk)
	drawLines(img, face, lines, 0, y0+padY, lineH, colInk, false, x0+8+padX)
	return img
}

// drawCaption — pastda subtitr: to'q yarim shaffof plashka, oq matn, markazda.
func drawCaption(W, H int, text string) image.Image {
	img := image.NewRGBA(image.Rect(0, 0, W, H))
	short := W
	if H < short {
		short = H
	}
	size := float64(short) * 0.05
	face := montFace(true, size)
	text = fitText(face, text)
	lines := wrapText(face, text, W*82/100)
	if len(lines) > 3 {
		lines = lines[:3]
	}
	lineH := int(size * 1.25)
	tw := 0
	for _, l := range lines {
		if w := font.MeasureString(face, l).Ceil(); w > tw {
			tw = w
		}
	}
	padX, padY := int(size*0.6), int(size*0.35)
	bottom := H - H/9
	box := image.Rect(W/2-tw/2-padX, bottom-len(lines)*lineH-2*padY, W/2+tw/2+padX, bottom)
	fillRect(img, box, color.NRGBA{0x1E, 0x1B, 0x16, 0xc0})
	drawLines(img, face, lines, W/2, box.Min.Y+padY, lineH, colPaper, true, 0)
	return img
}

func writePNG(path string, img image.Image) error {
	f, err := os.Create(path)
	if err != nil {
		return err
	}
	enc := png.Encoder{CompressionLevel: png.BestSpeed}
	if err := enc.Encode(f, img); err != nil {
		f.Close()
		return err
	}
	return f.Close()
}
