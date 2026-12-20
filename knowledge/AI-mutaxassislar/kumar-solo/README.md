# Kumar & Solo — AI-эксперт для Claude Code

Задавайте вопросы по маркетингу, продажам, квалификации лидов и AI в бизнесе — и получайте
ответ в стиле и логике Kumar & Solo, со ссылками на их реальные посты в @solokumi.

> Это ИИ, обученный на публичных постах канала, а не сами авторы.

## Что внутри
- `solokumi/posts/` — 368 постов (по одному файлу)
- `solokumi/persona.md` — как эксперт рассуждает и отвечает
- `solokumi/thinking-algorithm.md` — 10 паттернов мышления с цитатами-доказательствами
- `solokumi/style-guide.md` — голос и стиль
- `solokumi/all-posts.md` — все посты одним файлом (для чтения глазами)
- `query.py` / `ingest.py` — локальный поиск по смыслу (без внешних API)

## Установка (один раз, ~2–5 минут)
Нужно: macOS/Linux, Python 3.9+, Claude Code, интернет при первом запуске.

```bash
cd kumar-solo-expert
./setup.sh
```
Скрипт создаст `.venv`, поставит зависимости и построит поисковый индекс
(при первом запуске скачается модель эмбеддингов, ~0.5 ГБ).

## Как пользоваться
Откройте папку `kumar-solo-expert` в Claude Code и напишите:
```
ask solokumi: как снизить стоимость лида в 2 раза?
```
Режим остаётся включённым — дальше просто задавайте вопросы. Выход: «стоп».

Поиск вручную (без Claude):
```bash
.venv/bin/python query.py solokumi "квалификация лидов" -k 6
```

## Windows
Вместо `./setup.sh`:
```
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python ingest.py solokumi
```
и в CLAUDE.md замените `.venv/bin/python` на `.venv\Scripts\python`.
