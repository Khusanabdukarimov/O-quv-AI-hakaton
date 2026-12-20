// Package auth: parol xeshlash va HS256 JWT tokenlar.
package auth

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

var ErrInvalidToken = errors.New("token yaroqsiz")

type Claims struct {
	Sub string `json:"sub"`
	Iat int64  `json:"iat"`
	Exp int64  `json:"exp"`
}

type Signer struct {
	secret []byte
	ttl    time.Duration
}

func NewSigner(secret string, ttl time.Duration) *Signer {
	return &Signer{secret: []byte(secret), ttl: ttl}
}

var b64 = base64.RawURLEncoding

const header = `{"alg":"HS256","typ":"JWT"}`

func (s *Signer) Sign(userID string) (string, error) {
	now := time.Now()
	payload, err := json.Marshal(Claims{Sub: userID, Iat: now.Unix(), Exp: now.Add(s.ttl).Unix()})
	if err != nil {
		return "", err
	}
	unsigned := b64.EncodeToString([]byte(header)) + "." + b64.EncodeToString(payload)
	return unsigned + "." + s.mac(unsigned), nil
}

func (s *Signer) Verify(token string) (*Claims, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return nil, ErrInvalidToken
	}
	unsigned := parts[0] + "." + parts[1]
	if !hmac.Equal([]byte(s.mac(unsigned)), []byte(parts[2])) {
		return nil, ErrInvalidToken
	}
	hdr, err := b64.DecodeString(parts[0])
	if err != nil || string(hdr) != header {
		return nil, ErrInvalidToken
	}
	raw, err := b64.DecodeString(parts[1])
	if err != nil {
		return nil, ErrInvalidToken
	}
	var c Claims
	if err := json.Unmarshal(raw, &c); err != nil || c.Sub == "" {
		return nil, ErrInvalidToken
	}
	if time.Now().Unix() >= c.Exp {
		return nil, ErrInvalidToken
	}
	return &c, nil
}

func (s *Signer) mac(data string) string {
	m := hmac.New(sha256.New, s.secret)
	m.Write([]byte(data))
	return b64.EncodeToString(m.Sum(nil))
}

func HashPassword(pw string) (string, error) {
	h, err := bcrypt.GenerateFromPassword([]byte(pw), bcrypt.DefaultCost)
	return string(h), err
}

func CheckPassword(hash, pw string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(pw)) == nil
}
