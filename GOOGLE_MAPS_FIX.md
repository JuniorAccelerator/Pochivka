# Отстраняване на Google Maps API Грешка

## Грешка: ApiProjectMapError

Това е стъпка-по-стъпка ръководство за отстраняване на `ApiProjectMapError` грешката.

## Стъпка 1: Активирайте Maps JavaScript API

1. Отидете на: https://console.cloud.google.com/apis/library/maps-backend.googleapis.com
2. **Уверете се че сте избрали правилния проект** (в горния десен ъгъл)
3. Ако API-то не е активирано, кликнете **"ENABLE"**
4. Изчакайте активирането да завърши (може да отнеме 1-2 минути)

## Стъпка 2: Активирайте Marker API (Важно!)

1. Отидете на: https://console.cloud.google.com/apis/library
2. Търсете "Maps JavaScript API" и уверете се че е **ENABLED**
3. Advanced Marker API обикновено е част от Maps JavaScript API

## Стъпка 3: Активирайте Geocoding API

1. Отидете на: https://console.cloud.google.com/apis/library/geocoding-backend.googleapis.com
2. Кликнете **"ENABLE"**

## Стъпка 4: Активирайте Billing (ЗАДЪЛЖИТЕЛНО!)

⚠️ **Google Maps API изисква активен billing account**

1. Отидете на: https://console.cloud.google.com/billing
2. Свържете billing account към вашия проект
3. Ако нямате billing account:
   - Кликнете "Link a billing account"
   - Следвайте инструкциите за създаване на billing account
   - Добавете валиден начин на плащане (кредитна карта)

**Важно:** Google дава **$200 безплатен кредит месечно**, което е достатъчно за ~28,000 зареждания на карти!

## Стъпка 5: Проверете API Key Restrictions

1. Отидете на: https://console.cloud.google.com/apis/credentials
2. Намерете вашия API key: `AIzaSyDm1uZQ8Z_0DrRgmGqgCIZBDk4ZSNMcpC4`
3. Кликнете за редакция

### Application Restrictions:

За **development**:
- Изберете **"None"**

За **production**:
- Изберете "HTTP referrers (web sites)"
- Добавете:
  ```
  localhost:3000/*
  localhost:3001/*
  yourdomain.com/*
  *.yourdomain.com/*
  ```

### API Restrictions:

- Изберете **"Restrict key"**
- Добавете следните APIs:
  - ✅ Maps JavaScript API
  - ✅ Geocoding API
  - ✅ Maps Static API (опционално)

4. Кликнете **"SAVE"**

## Стъпка 6: Изчакайте Промените да Влязат в Сила

⏱️ API ключовете понякога се кешират и промените отнемат **до 5 минути** за да влязат в сила.

1. Изчакайте 2-5 минути след направените промени
2. Рестартирайте вашия dev server:
   ```bash
   npm run dev
   ```
3. Опитайте картата отново

## Стъпка 7: Проверете Console-а

Отворете браузър конзолата (F12 → Console) и потърсете:

### Ако виждате:
```
Google Maps API Project Error - необходими стъпки:
1. Активирайте Maps JavaScript API
2. Активирайте Billing
3. Проверете API key restrictions
```

Това означава че една от горните стъпки не е завършена правилно.

### Ако виждате друга грешка:
- `RefererNotAllowedMapError` → Проблем с HTTP referrer restrictions (Стъпка 5)
- `ApiNotActivatedMapError` → Maps JavaScript API не е активирано (Стъпка 1)
- `REQUEST_DENIED` → Billing не е активирано (Стъпка 4)

## Стъпка 8: Тестване

След като сте завършили всички стъпки:

1. Рестартирайте dev server: `npm run dev`
2. Отворете dashboard-а
3. Кликнете бутона "Карти"
4. Картата трябва да се зареди без грешки

## Често Срещани Проблеми

### "Billing not enabled"
**Решение:** Трябва да активирате billing дори и да не възнамерявате да превишите безплатния лимит.

### "API key не работи"
**Решение:**
1. Проверете че API key-а е копиран правилно в `.env.local`
2. Уверете се че няма интервали или кавички около ключа
3. Рестартирайте dev server след промяна на `.env.local`

### "Картата остава празна"
**Решение:**
1. Проверете browser console за грешки
2. Уверете се че имате координати за локациите в базата данни
3. Проверете network tab дали API заявките се изпращат

## Проверка на Активирани API-та

Бърза проверка всички API-та са активирани:

1. Отидете на: https://console.cloud.google.com/apis/dashboard
2. Трябва да виждате:
   - ✅ Maps JavaScript API - Enabled
   - ✅ Geocoding API - Enabled
3. Също трябва да виждате активен billing account

## Контакт за Помощ

Ако след всички стъпки картата все още не работи:
1. Проверете console-a за конкретна грешка
2. Споделете грешката в GitHub issues
3. Уверете се че сте изчакали 5 минути след промените в Google Cloud Console
