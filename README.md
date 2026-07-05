# Blagoevgrad Bilingual Static Site

Двуезично статично копие и UX/технологично подобрение на публичния сайт на Община Благоевград: https://blagoevgrad.bg/

## Какво съдържа

- `index.html` - статичен SPA интерфейс, готов за GitHub Pages.
- `public/css/styles.css` - responsive стилове без външни платени зависимости.
- `public/js/app.js` - търсене, езиков превключвател, детайлни панели и рендериране на данните.
- `public/data/site-data.json` - локален snapshot от публичните данни.
- `public/assets/original/` - официални лога и изображения от оригиналния сайт.
- `audit/` - screenshots и писмен одит.
- `scripts/` - инструменти за обновяване на snapshot-а.

## Локално стартиране

От папката на проекта:

```powershell
node scripts\static_server.mjs 4173
```

След това отворете:

```text
http://127.0.0.1:4173/
```

Алтернатива, ако предпочитате Python:

```powershell
python -m http.server 4173
```

## Обновяване на данните

Бърз/лек snapshot за разработка:

```powershell
python scripts\update_snapshot.py
```

Пълен crawl на всички публично отчетени новинарски страници и всички страници на вътрешните категории:

```powershell
python scripts\update_snapshot.py --full-news --all-categories --full-categories
```

Внимание: пълният crawl може да създаде голямо хранилище, защото оригиналният сайт отчита 8 938 новини и 1 386 обяви.

## GitHub Pages публикуване

1. Създайте нов GitHub repository.
2. В тази папка изпълнете:

```powershell
git add .
git commit -m "Create bilingual Blagoevgrad static site"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

3. В GitHub отворете `Settings` -> `Pages`.
4. В `Build and deployment` изберете:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/ (root)`
5. Запазете. След няколко минути сайтът ще бъде достъпен на:

```text
https://<your-user>.github.io/<your-repo>/
```

## Бележка за превода

Публичните данни на оригиналния сайт не съдържат официален пълен английски превод за всички архивни записи. Затова новият сайт превежда интерфейса и основните секции, но пази оригиналното българско съдържание без неофициални промени и добавя работещи връзки към източника.
