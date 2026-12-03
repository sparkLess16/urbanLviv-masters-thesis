# 📘 UrbanLviv

> Вебзастосунок для подання та обробки міських звернень мешканців Львова.

Звернення можна подавати з картою та адресою, шукати схожі звернення, підтримувати вже подані замість дублікатів, бачити групи звернень (кластери) з відповідальною службою. Схожість рахується за змістом тексту (embeddings) і відстанню.

## Автор

- **ПІБ:** Герус Андріана Орестівна
- **Група:** ФЕІм-22
- **Керівник:** Шувар Роман Ярославович, кандидат фізико-математичних наук, доцент
- **Період виконання:** 26.06.2026 – 08.12.2026

## Загальна інформація

- **Тип проєкту:** вебзастосунок (клієнт-серверний).
- **Мова програмування:** JavaScript (Node.js на сервері, React у браузері).

## Технології

- **Frontend:** React 19, React Router 7, Leaflet (карта OpenStreetMap).
- **Backend:** Node.js, Express 5, Mongoose.
- **База даних:** MongoDB Atlas із Vector Search (єдине сховище, у тому числі для векторів).
- **Зовнішні сервіси:** Gemini API (embeddings, аналіз звернень, арбітр кластеризації), Nominatim (геокодування), Google Identity Services (вхід), Cloudinary (фото), Brevo SMTP (листи).

## Опис функціоналу

- **Подання звернення з карти:** мешканець ставить точку на карті, адреса й район заповнюються автоматично.
- **Підказки під час введення:** поки мешканець пише опис, під полем з'являються до трьох схожих звернень поблизу з відсотком схожості.
- **Діалог перед відправленням:** якщо звернення дуже схоже на наявне поруч, система пропонує підтримати наявне замість створення дубліката.
- **Підтримка звернення:** мешканець може підтримати чуже звернення з коментарем і власною точкою на карті, змінити або скасувати підтримку.
- **Схожі звернення на сторінці звернення:** блок пов'язаних звернень за змістом і місцем.
- **Кластери проблем:** звернення про одну проблему в одному місці автоматично об'єднуються в кластер; кількість кластерів не задається наперед, спірні випадки вирішує мовна модель.
- **Відповідальна служба:** для кожного кластера автоматично визначається служба за типом проблеми й районом.
- **Карта й список кластерів:** фільтри за районом і статусом, кластери впорядковані за кількістю звернень.
- **Сповіщення:** автор і всі, хто підтримав звернення, отримують сповіщення про зміну його статусу.
- **Рейтинг актуальних звернень:** враховує пріоритет, реакції, коментарі й кількість підтримок.
- **Панель адміністратора:** зміна статусу й пріоритету звернень, рівень критичності від Gemini.
- **Вхід:** за email і паролем (з підтвердженням пошти) або через Google.

## Основні файли

<!-- prettier-ignore -->
| Файл | Призначення |
| --- | --- |
| `backend/src/server.js` | Запуск сервера й підключення до бази |
| `backend/src/app.js` | Налаштування Express і підключення маршрутів API |
| `backend/src/services/similarityService.js` | Пошук схожих звернень: комбінована оцінка змісту й відстані |
| `backend/src/services/suggestService.js` | Підказки під час введення й ознака сильного збігу для діалогу |
| `backend/src/services/supportService.js` | Правила підтримки звернення |
| `backend/src/services/supportNotificationService.js` | Сповіщення тим, хто підтримав, про зміну статусу |
| `backend/src/services/clusteringService.js` | Інкрементне групування звернень у кластери |
| `backend/src/services/clusterJudgeService.js` | Мовна модель як арбітр для спірних пар |
| `backend/src/services/embeddingService.js` | Векторні представлення тексту (Gemini API) |
| `backend/src/services/geocodingService.js` | Адреса за точкою на карті та навпаки (Nominatim) |
| `backend/src/config/responsibleServices.js` | Відповідність типу проблеми й відповідальної служби |
| `backend/src/models/` | Схеми MongoDB: `Report`, `ReportCluster`, `Comment` (зокрема підтримки), `User`, `Notification`, `Reaction` |
| `src/components/ReportForm.js` | Форма подання звернення з підказками |
| `src/components/SubmitDuplicateDialog.js` | Діалог «таке звернення вже є» перед відправленням |
| `src/components/SupportDialog.js` | Вікно підтримки звернення |
| `src/components/ClusterExplorer.js` | Блок кластерів: список і карта |

## Вимоги

- Node.js 20 або новіше, npm.
- Кластер MongoDB Atlas (достатньо безкоштовного M0).
- Ключ Gemini API (Google AI Studio).
- За потреби: OAuth Client ID (Google), акаунти Cloudinary і Brevo.

## Клонування репозиторію

```bash
git clone https://github.com/sparkLess16/urbanLviv-masters-thesis.git
cd urbanLviv-masters-thesis
```

## Налаштування змінних середовища

Секрети зберігаються лише у змінних середовища, у репозиторій не потрапляють (`.env` у `.gitignore`).

<!-- prettier-ignore -->
| Файл | Призначення |
| --- | --- |
| `backend/.env` | Backend: `PORT`, `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `BREVO_SMTP_HOST`, `BREVO_SMTP_PORT`, `BREVO_SMTP_USER`, `BREVO_SMTP_PASS`, `EMAIL_FROM` |
| `.env.local` (корінь) | Frontend: `REACT_APP_API_URL`, `REACT_APP_GOOGLE_CLIENT_ID` |

Необов'язкові змінні backend: `EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS`, `CLUSTER_JUDGE` (`off` вимикає арбітра), `CLUSTER_JUDGE_MODEL`, `EXPERIMENT_DB_NAME`, `LOAD_DB_NAME`.

## Встановлення і запуск

```bash
# backend
cd backend
npm install
npm run dev          # http://localhost:5000

# frontend (в іншому терміналі, з кореня проєкту)
npm install
npm start            # http://localhost:3000
```

## Одноразова підготовка бази (Atlas)

Виконуються з папки `backend`, команди безпечно повторювати.

```bash
npm run index:vector     # індекс Atlas Vector Search reports_embedding_index (768 вимірів, косинусна схожість)
npm run index:comments   # унікальний індекс «одна підтримка від користувача на звернення»
```

Просторовий індекс `2dsphere` на полі `geo` створюється автоматично під час першого запуску.

Якщо в базі вже є звернення без координат чи векторів:

```bash
npm run geocode:legacy         # координати для старих звернень
npm run backfill:embeddings    # вектори (один запит до Gemini на звернення)
npm run backfill:clusters      # кластери
npm run backfill:services      # відповідальні служби кластерів
```

Межі районів лежать у `backend/data/lviv_districts.geojson` (з OpenStreetMap, © OpenStreetMap contributors); оновити їх можна командою `npm run fetch:districts`.

## Приклади API

Усі запити, крім входу й реєстрації, потребують заголовка `Authorization: Bearer <token>`.

### Вхід

**POST /api/auth/login**

```json
{ "email": "user@example.com", "password": "your_password" }
```

Відповідь:

```json
{ "token": "jwt_token_here", "user": { "...": "..." } }
```

### Підказки під час введення

**POST /api/reports/suggest** (не більше 10 запитів на хвилину)

```json
{
  "title": "Garbage bins full near the bus stop",
  "description": "The trash bins next to the bus stop haven't been emptied for several days.",
  "lat": 49.8397,
  "lng": 24.0297
}
```

Відповідь (до трьох звернень):

```json
{
  "items": [
    {
      "reportId": "...",
      "title": "Overflowing garbage containers",
      "distance_m": 15,
      "match_percent": 93,
      "strong_match": true
    }
  ]
}
```

`strong_match: true` означає, що клієнт покаже діалог «таке звернення вже є» перед відправленням.

### Схожі звернення

**GET /api/reports/:id/related** — звернення, схожі на вказане, за змістом і місцем.

**GET /api/reports/search?q=текст&lat=&lng=** — пошук звернень за змістом тексту; якщо передано точку, враховується й відстань.

### Підтримка звернення

**POST /api/reports/:id/support**

```json
{
  "comment": "The same problem near my entrance",
  "lat": 49.8399,
  "lng": 24.0301,
  "via": "hint"
}
```

Усі поля необов'язкові; `via` — звідки прийшла підтримка: `hint` (підказка) або `submit_dialog` (діалог). Відповідь:

```json
{
  "id": "...",
  "report_id": "...",
  "distance_m": 35,
  "supported_by_count": 4,
  "supported_by_me": true
}
```

**PUT /api/reports/:id/support** — змінити коментар чи точку; **DELETE /api/reports/:id/support** — скасувати підтримку.

### Кластери

**GET /api/clusters?district_id=&status=open** — список кластерів (`status`: `open`, `resolved`, `closed`, `all`). Для кожного кластера: назва, кількість звернень, скільки з них у роботі, відповідальна служба, центр на карті.

**GET /api/clusters/:id** — кластер і його звернення.

## Інструкція для користувача

1. **Вхід.** Зареєструйтеся за email (підтвердіть пошту за посиланням з листа) або увійдіть через Google.
2. **Подання звернення.** У формі **Report a problem** поставте точку на карті — адреса й район заповняться самі. Виберіть тип і терміновість, напишіть назву й опис.
3. **Підказки.** Поки ви пишете опис, під полем можуть з'явитися схожі звернення поблизу (**Similar reports nearby**). Якщо це ваша проблема, натисніть **Support report**, щоб підтримати наявне звернення замість нового. **View full report** відкриває сторінку звернення.
4. **Відправлення.** Натисніть **Submit report**. Якщо звернення дуже схоже на наявне поруч, з'явиться діалог: можна підтримати наявне (**Support this report**) або все одно подати своє.
5. **Мої звернення.** Вкладки над списком: **All** — усі звернення, **Top** — найактуальніші, **Yours** — ваші, **Supported** — ті, що ви підтримали. Підтримку можна змінити або скасувати на сторінці звернення.
6. **Кластери проблем.** У блоці **Problem clusters** на головній сторінці видно карту й список проблем міста з кількістю звернень і відповідальною службою; фільтри — за районом і статусом. Вибір кластера показує на карті його звернення.
7. **Сповіщення.** Дзвіночок у верхньому меню показує зміни статусу ваших звернень і тих, які ви підтримали.
8. **Адміністратор** у панелі **Administration Control Panel** змінює статус і пріоритет звернень і бачить рівень критичності, визначений Gemini.

## Проблеми і рішення

<!-- prettier-ignore -->
| Проблема | Рішення |
| --- | --- |
| Gemini повертає помилку 429 (перевищено ліміт запитів безкоштовного тарифу) | Зачекати хвилину й повторити. Звернення все одно зберігається, а вектор і оцінку критичності можна дорахувати пізніше: `npm run backfill:embeddings` (з папки `backend`) і кнопка повторного AI-аналізу в панелі адміністратора |
| Під час введення опису не з'являються підказки | Назва й опис разом мають містити щонайменше 20 символів, а точку має бути поставлено на карті. Підказки показують лише схожі звернення інших користувачів поблизу; вирішені й скасовані звернення не показуються |

## Тести та перевірка коду

```bash
cd backend
npm test           # 145 тестів (вбудований test runner Node.js)
npm run lint
npm run format:check

# frontend (з кореня проєкту)
npm test -- --watchAll=false   # 51 тест (Jest, React Testing Library)
```

## Дослідження (експерименти)

Дослідницькі скрипти працюють в окремих базах із «experiment» у назві й не зачіпають робочу базу. Дані оцінювального набору лежать у `backend/data/eval/`.

```bash
npm run seed:dataset                  # 349 розмічених звернень -> urbanlviv_experiments
npm run eval:similarity -- --sweep    # Precision@5, стратегії та α
npm run eval:bootstrap                # довірчі інтервали Precision@5 (бутстреп за групами)
npm run eval:duplicates               # пороги підказки й діалогу
npm run eval:clustering               # метрики кластеризації
npm run judge:pairs -- --split tune   # відповіді арбітра для спірних пар (кеш у data/cache)
npm run eval:clustering -- --only test --judge data/cache/judge_pairs.json --low 0.83 --high 0.9
npm run compare:models                # порівняння двох моделей embeddings
npm run seed:load                     # 10 000 синтетичних звернень -> urbanlviv_experiments_load
npm run measure:latency               # час відповіді (NFR-01)
```

Після `seed:load` для навантажувальної бази потрібен векторний індекс: запустіть `index:vector` з `-- --experiment` та змінною `EXPERIMENT_DB_NAME=urbanlviv_experiments_load`. Безкоштовний Atlas M0 дозволяє не більше трьох таких індексів.

## Структура

```
src/                 frontend (React)
backend/src/         API: routes, controllers, models, services, utils
backend/scripts/     одноразові та дослідницькі скрипти
backend/data/        межі районів, оцінювальний набір, результати вимірювань
backend/tests/       автоматичні тести
```

## Використані джерела

- MongoDB Atlas Vector Search: https://www.mongodb.com/docs/atlas/atlas-vector-search/
- Gemini API (embeddings і моделі): https://ai.google.dev/gemini-api/docs
- Leaflet: https://leafletjs.com/reference.html
- Nominatim (OpenStreetMap): https://nominatim.org/release-docs/latest/
