# Supabase Database Setup

## Как да приложите миграциите

### Опция 1: Чрез Supabase Dashboard (Препоръчително за хакатон)

1. Отворете вашия Supabase проект на https://supabase.com/dashboard
2. Отидете на **SQL Editor** в лявото меню
3. Създайте нов query
4. Копирайте съдържанието на `migrations/20250115000001_initial_schema.sql`
5. Изпълнете query-то
6. Повторете за `migrations/20250115000002_rls_policies.sql`

### Опция 2: Чрез Supabase CLI

Ако имате инсталиран Supabase CLI:

```bash
# Свържете се към вашия проект
supabase link --project-ref your-project-ref

# Приложете миграциите
supabase db push
```

## Database Schema

### Таблици

- **users** - Потребители (extends auth.users)
  - Roles: `user`, `police`

- **locations** - Обекти/локации за мониторинг
  - Types: `supermarket`, `fire`, `accident`, `other`

- **user_locations** - Mapping между потребители и локации

- **recordings** - Видео записи от камери
  - Status: `pending`, `reviewed`, `escalated`, `dismissed`
  - Severity rating: 1-10 (за пожари и катастрофи)

- **analytics** - Статистики за прегледани записи

### Row Level Security (RLS)

- Потребители виждат само записи за техните assigned locations
- Police role вижда всички locations и recordings
- Recordings могат да се изтриват само когато са marked as dismissed
- n8n може да insert-ва нови recordings чрез service role key

## Тестови данни

За да тествате приложението, можете да създадете тестови данни:

```sql
-- Създаване на тестова локация
INSERT INTO locations (name, type, address)
VALUES ('NRJ Go', 'supermarket', 'бул. Витоша 1, София');

-- Assign location към потребител (след като се регистрира)
INSERT INTO user_locations (user_id, location_id)
VALUES ('user-uuid-here', 'location-uuid-here');
```
