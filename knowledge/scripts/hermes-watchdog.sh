#!/bin/bash
# Hermes watchdog: STT server va gateway ishlayotganini har 2 daqiqada tekshiradi,
# to'xtagan bo'lsa qayta yoqadi va Telegram'da xabar beradi.
export PATH="/Users/moxirmirzaxmedov/.hermes/tools/node-26.12.1-darwin-arm64/bin:/Users/moxirmirzaxmedov/.hermes/tools/ffmpeg-9.0.1-darwin-arm64:$(dirname /Users/moxirmirzaxmedov/.hermes/hermes-agent/.hermes/bin/hermes):/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin"
LOG="/Users/moxirmirzaxmedov/.hermes/logs/watchdog.log"
ENV="/Users/moxirmirzaxmedov/.hermes/.env"
log() { echo "$(date '+%F %T') $*" >> "$LOG"; }
notify() {
  TOKEN=$(grep -E '^TELEGRAM_BOT_TOKEN=' "$ENV" | tail -1 | cut -d= -f2-)
  CHAT=$(grep -E '^TELEGRAM_ALLOWED_USERS=' "$ENV" | tail -1 | cut -d= -f2- | cut -d, -f1)
  [ -n "$TOKEN" ] && [ -n "$CHAT" ] && curl -s -m 20 "https://api.telegram.org/bot$TOKEN/sendMessage" \
    --data-urlencode "chat_id=$CHAT" --data-urlencode "text=🛠 $1" >/dev/null
}

# 1) STT server
if ! curl -s -m 5 http://127.0.0.1:4041/health | grep -q '"ok":true'; then
  log "STT server javob bermadi, qayta yoqyapman"
  launchctl kickstart -k "gui/$(id -u)/ai.hermes.stt-proxy" 2>>"$LOG" || \
    launchctl bootstrap "gui/$(id -u)" "/Users/moxirmirzaxmedov/Library/LaunchAgents/ai.hermes.stt-proxy.plist" 2>>"$LOG"
  sleep 3
  if curl -s -m 5 http://127.0.0.1:4041/health | grep -q '"ok":true'; then
    log "STT server tiklandi"; notify "Ovoz→matn serveri to'xtab qolgan edi, qayta ishga tushirdim. Ovozli xabarlar yana ishlaydi."
  else
    log "STT server tiklanmadi"; notify "Ovoz→matn serveri ishlamayapti va o'zim tiklay olmadim. Hozircha yozib yuboring. Jurnal: ~/.hermes/logs/stt-proxy.log"
  fi
fi

# 2) Gateway (Telegram bot). ensure ishlayotgan gateway'ga tegmaydi, faqat to'xtagan bo'lsa yoqadi.
PID=$(cat "/Users/moxirmirzaxmedov/.hermes/gateway.pid" 2>/dev/null | grep -o '[0-9]\+' | head -1)
if [ -z "$PID" ] || ! kill -0 "$PID" 2>/dev/null; then
  log "Gateway ishlamayapti, ishga tushiryapman"
  if hermes gateway ensure --json --timeout 90 >>"$LOG" 2>&1; then
    log "Gateway tiklandi"; notify "Bot (gateway) to'xtab qolgan edi, qayta ishga tushirdim. Oxirgi xabaringiz javobsiz qolgan bo'lsa, qayta yuboring."
  else
    log "Gateway tiklanmadi"
  fi
fi
