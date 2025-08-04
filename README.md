# Quality Control System

Website quality control untuk manajemen produk dengan fitur autentikasi dan CRUD operations.

## Fitur

### Sistem Autentikasi

- **Login Multi-cara**: Masuk menggunakan email atau nomor HP
- **Role-based Access**: Dua tipe user (User dan Admin)
- **Admin Creation**: Akun admin dibuat melalui script terpisah
- **Secure Authentication**: JWT token dengan cookie-based session

### Manajemen Produk (CRUD)

- **Create** (Hanya Admin): Tambah produk baru dengan field:
  - Nama Barang
  - Kode/ID Barang (Auto-generated unique)
  - Kuantity/Jumlah Barang
  - Upload Gambar Produk (dari galeri atau kamera)
- **Read**: User dapat melihat semua produk yang dibuat admin
- **Update** (Hanya Admin): Edit produk yang ada
- **Delete** (Hanya Admin): Hapus produk

### Authorization

- **User**: Hanya dapat melihat produk yang dibuat admin
- **Admin**: Dapat melakukan semua operasi CRUD produk
- **Protected routes**: Middleware untuk melindungi halaman

## Tech Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: SQLite dengan Prisma ORM
- **Authentication**: JWT dengan bcryptjs
- **File Upload**: Support image upload dari galeri dan kamera

## Instalasi dan Setup

1. **Clone repository**

   ```bash
   git clone <repository-url>
   cd qc-website
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Setup environment variables**

   ```bash
   # Copy .env.example to .env
   # Update environment variables sesuai kebutuhan
   ```

4. **Setup database**

   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```

5. **Setup database**

   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```

6. **Create admin user**

   ```bash
   npm run create-admin
   ```

   Admin credentials will be:

   - Email: admin@qc.com
   - Password: admin123

7. **Run development server**

8. **Buka aplikasi**
   ```
   http://localhost:3000
   ```

## Struktur Project

```
src/
├── app/
│   ├── api/
│   │   ├── auth/          # Authentication endpoints
│   │   └── products/      # Product CRUD endpoints
│   ├── dashboard/         # Dashboard page
│   ├── login/            # Login page
│   ├── register/         # Register page
│   └── layout.tsx        # Root layout
├── lib/
│   ├── auth.ts           # Authentication utilities
│   └── prisma.ts         # Prisma client setup
└── types/
    └── index.ts          # TypeScript type definitions
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register user baru
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user info

### Products

- `GET /api/products` - Get semua produk
- `POST /api/products` - Buat produk baru
- `GET /api/products/[id]` - Get produk by ID
- `PUT /api/products/[id]` - Update produk
- `DELETE /api/products/[id]` - Delete produk

## Database Schema

### Users Table

- `id`: String (cuid)
- `email`: String (unique, optional)
- `phone`: String (unique, optional)
- `password`: String (hashed)
- `role`: Enum (USER/ADMIN)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Products Table

- `id`: String (cuid)
- `name`: String
- `code`: String (unique)
- `quantity`: Integer
- `imageUrl`: String (optional)
- `createdBy`: String (foreign key to users)
- `createdAt`: DateTime
- `updatedAt`: DateTime

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build untuk production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Database Management

- `npx prisma studio` - Open Prisma Studio untuk database management
- `npx prisma migrate dev` - Create dan apply new migration
- `npx prisma generate` - Generate Prisma client

## Login Credentials

### Admin Account (Pre-created)

- **Email**: `admin@qc.com`
- **Password**: `admin123`
- **Role**: Admin (dapat CRUD produk)

### User Account

- Daftar sendiri melalui halaman register
- **Role**: User (hanya dapat melihat produk)

1. Build aplikasi:

   ```bash
   npm run build
   ```

2. Setup environment variables di hosting platform

3. Deploy ke platform pilihan (Vercel, Netlify, dll)

## Kontribusi

1. Fork repository
2. Buat feature branch
3. Commit changes
4. Push ke branch
5. Buat Pull Request

## License

MIT License
