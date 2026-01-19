# Employee Tracker System

A comprehensive full-stack Employee Management System with real-time attendance tracking, work reporting, and administrative controls. Built with modern web technologies for seamless performance and user experience.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.1.1-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?logo=node.js)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?logo=postgresql)

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [System Architecture](#-system-architecture)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [Database Schema](#-database-schema)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

## ✨ Features

### For Employees
- **🔐 Secure Authentication**: JWT-based authentication with refresh tokens
- **📍 Geolocation Attendance**: Mark attendance with office location verification (150m radius)
- **⏱️ Time Tracking**: Automated check-in/check-out with work hours calculation
- **📝 Work Reports**: Submit daily work summaries with time tracking
- **📊 Personal Dashboard**: View attendance history and monthly statistics
- **📅 Monthly View**: Comprehensive monthly attendance and work reports calendar
- **👤 Profile Management**: View and update personal information

### For Administrators
- **👥 Employee Management**: Create, edit, and manage employee accounts
- **🏢 Department Management**: Organize employees into departments
- **📈 Analytics Dashboard**: Real-time statistics and insights
- **📊 Attendance Monitoring**: Track attendance across all employees
- **📄 Report Management**: View and manage employee work reports
- **📤 Data Export**: Export attendance and reports to CSV format
- **🔍 Advanced Filtering**: Filter by department, date range, and status
- **📱 Responsive Design**: Fully responsive admin panel for all devices

### Additional Features
- **🌙 Modern UI**: Beautiful gradient design with glassmorphism effects
- **🔒 Role-Based Access Control**: Separate views for ADMIN and EMPLOYEE roles
- **📱 Mobile Responsive**: Optimized for desktop, tablet, and mobile devices
- **⚡ Real-time Updates**: Instant data synchronization
- **🎨 Professional Design**: Purple-pink gradient theme with modern aesthetics

## 🛠️ Tech Stack

### Frontend
- **React 19.1.1** - Modern UI library
- **Vite** - Next-generation frontend tooling
- **Redux Toolkit 2.8.2** - State management
- **React Router DOM 7.8.2** - Client-side routing
- **Axios 1.11.0** - HTTP client
- **Tailwind CSS 4.1.12** - Utility-first CSS framework
- **React Icons 5.5.0** - Icon library

### Backend
- **Node.js 18.x** - JavaScript runtime
- **Express 5.1.0** - Web framework
- **Prisma 6.14.0** - Next-generation ORM
- **PostgreSQL** - Robust relational database
- **JWT (jsonwebtoken 9.0.2)** - Authentication
- **bcryptjs 3.0.2** - Password hashing
- **json2csv 6.0.0** - CSV export functionality
- **Morgan 1.10.1** - HTTP request logger

### Development Tools
- **ESLint** - Code linting
- **Nodemon** - Development server
- **dotenv** - Environment variable management

## 🏗️ System Architecture

```
Employee_Tracker_System/
├── Employee_Tracker_Client_Prod/     # React Frontend
│   ├── src/
│   │   ├── assets/                   # Images and static files
│   │   ├── components/               # Reusable React components
│   │   │   ├── ProtectedRoute.jsx   # Route protection
│   │   │   ├── Logout.jsx           # Logout functionality
│   │   │   ├── EmployeeProfile.jsx  # Profile component
│   │   │   └── ErrorFound.jsx       # Error page
│   │   ├── pages/                    # Page components
│   │   │   ├── Login.jsx            # Login page
│   │   │   ├── SignUp.jsx           # Signup page
│   │   │   ├── Dashboard.jsx        # Employee dashboard
│   │   │   └── Admin.jsx            # Admin dashboard
│   │   ├── store/                    # Redux store
│   │   │   ├── store.js             # Store configuration
│   │   │   └── authSlice.js         # Auth state management
│   │   ├── App.jsx                   # Main app component
│   │   └── main.jsx                  # Entry point
│   └── utils/
│       └── axiosInstance.js          # Axios configuration
│
└── Employee_Tracker_Server_Prod/    # Node.js Backend
    ├── controllers/                  # Business logic
    │   ├── authController.js        # Authentication
    │   ├── userController.js        # User management
    │   ├── attendanceController.js  # Attendance tracking
    │   ├── reportController.js      # Work reports
    │   └── departmentController.js  # Department management
    ├── routes/                       # API routes
    │   ├── authRoutes.js
    │   ├── userRoutes.js
    │   ├── attendanceRoutes.js
    │   ├── reportRoutes.js
    │   └── departmentRoutes.js
    ├── middleware/                   # Custom middleware
    │   └── errorMiddleware.js       # Error handling
    ├── prisma/                       # Database
    │   └── schema.prisma            # Database schema
    ├── utils/                        # Utilities
    │   └── prismaClient.js          # Prisma client
    └── server.js                     # Server entry point
```

## 📦 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v18 or higher)
- **PostgreSQL** (v12 or higher)
- **npm** or **yarn**
- **Git**

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/employee-tracker-system.git
cd employee-tracker-system
```

### 2. Backend Setup

```bash
cd Employee_Tracker_Server_Prod

# Install dependencies
npm install

# Set up environment variables (see below)
cp .env.example .env

# Generate Prisma Client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# (Optional) Seed the database
npx prisma db seed

# Start the development server
npm run dev
```

The backend server will start on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd ../Employee_Tracker_Client_Prod

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Start the development server
npm run dev
```

The frontend will start on `http://localhost:5173`

## 🔐 Environment Variables

### Backend (.env)

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/employee_tracker"

# JWT Secrets
JWT_ACCESS_SECRET=your_access_secret_key_here
JWT_REFRESH_SECRET=your_refresh_secret_key_here

# Admin Secret (for creating admin accounts)
ADMIN_SECRET=your_admin_secret_here

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:5173
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:5000
```

## 📖 Usage

### Initial Setup

1. **Start Both Servers**: Ensure both backend (port 5000) and frontend (port 5173) are running
2. **Create Admin Account**: Use the signup endpoint with the admin secret
3. **Login**: Access the system at `http://localhost:5173`

### Employee Workflow

1. **Login**: Use your credentials to access the dashboard
2. **Mark Attendance**: Click "Mark Present" (requires being within 150m of office location)
3. **Check In/Out**: Track your working hours with check-in and check-out
4. **Submit Work Report**: Write and submit daily work summaries
5. **View History**: Access monthly view to see attendance and report history

### Admin Workflow

1. **Access Admin Panel**: Login with admin credentials and navigate to `/admin`
2. **Manage Employees**: Add, edit, or remove employee accounts
3. **Create Departments**: Organize employees into departments
4. **Monitor Attendance**: View real-time attendance statistics
5. **Review Reports**: Access and manage all employee work reports
6. **Export Data**: Download attendance and reports in CSV format

## 🔌 API Documentation

### Authentication Endpoints

```
POST   /api/auth/signup          # Register new user
POST   /api/auth/login           # User login
POST   /api/auth/refresh-token   # Refresh access token
POST   /api/auth/logout          # User logout
```

### User Management

```
GET    /api/users                # Get all users (Admin)
GET    /api/users/:id            # Get user by ID
POST   /api/users                # Create user (Admin)
PUT    /api/users/:id            # Update user
DELETE /api/users/:id            # Delete user (Admin)
PATCH  /api/users/:id/toggle-status  # Toggle user active status
```

### Attendance

```
POST   /api/attendance           # Mark attendance
GET    /api/attendance           # Get user attendance
GET    /api/attendance/summary   # Get attendance summary (Admin)
GET    /api/attendance/present-today  # Get today's present employees
GET    /api/attendance/export/csv     # Export attendance to CSV
```

### Work Reports

```
POST   /api/reports              # Submit work report
GET    /api/reports              # Get reports (filtered)
GET    /api/reports/:id          # Get report by ID
DELETE /api/reports/:id          # Delete report (Admin)
```

### Departments

```
GET    /api/departments          # Get all departments
POST   /api/departments          # Create department (Admin)
PUT    /api/departments/:id      # Update department (Admin)
DELETE /api/departments/:id      # Delete department (Admin)
```

## 🗄️ Database Schema

### User Model
- `id`: Auto-increment primary key
- `name`: Employee name
- `email`: Unique email address
- `phone`: Unique phone number (optional)
- `password`: Hashed password
- `role`: ADMIN | EMPLOYEE
- `departmentId`: Foreign key to Department
- `joinDate`: Date of joining
- `active`: Account status
- `createdAt`, `updatedAt`: Timestamps

### Department Model
- `id`: Auto-increment primary key
- `name`: Unique department name

### Attendance Model
- `id`: Auto-increment primary key
- `userId`: Foreign key to User
- `date`: Attendance date (unique per user per day)
- `checkIn`: Check-in timestamp
- `checkOut`: Check-out timestamp
- `minutes`: Total work minutes
- `status`: PRESENT | ABSENT | HALF_DAY | LEAVE
- `source`: Source of attendance marking
- `notes`: Additional notes
- `createdAt`: Timestamp

### WorkReport Model
- `id`: Auto-increment primary key
- `userId`: Foreign key to User
- `date`: Report date (unique per user per day)
- `summary`: Work description
- `totalMinutes`: Total work minutes
- `createdAt`: Timestamp

### Session Model
- `id`: Auto-increment primary key
- `userId`: Foreign key to User
- `refreshToken`: JWT refresh token
- `userAgent`: User agent string
- `ip`: IP address
- `expiresAt`: Token expiration
- `createdAt`: Timestamp

## 🎨 Screenshots

### Employee Dashboard
- Clean, modern interface with purple-pink gradients
- Real-time attendance status
- Time tracking with work hours display
- Work report submission area
- Monthly attendance calendar

### Admin Dashboard
- Comprehensive statistics overview
- Employee management table with search and filters
- Department organization
- Export functionality
- Responsive design for all screen sizes

## 🛡️ Security Features

- **JWT Authentication**: Secure token-based authentication
- **Refresh Tokens**: HTTP-only cookies for enhanced security
- **Password Hashing**: bcrypt with salt rounds
- **CORS Protection**: Configured CORS policies
- **Role-Based Access**: Separate permissions for admin and employees
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Centralized error handling middleware

## 🌐 Deployment

### Backend Deployment (Vercel/Railway/Render)

1. Set up PostgreSQL database
2. Configure environment variables
3. Run migrations: `npx prisma migrate deploy`
4. Deploy using platform CLI or Git integration

### Frontend Deployment (Vercel/Netlify)

1. Update API URL in environment variables
2. Build production bundle: `npm run build`
3. Deploy `dist` folder to hosting platform

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Coding Standards

- Follow ESLint configuration
- Write meaningful commit messages
- Add comments for complex logic
- Update documentation for new features

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **AIM Technologies** - *Initial work*

## 🙏 Acknowledgments

- React and Vite teams for excellent development tools
- Prisma for the amazing ORM
- Tailwind CSS for the utility-first framework
- All contributors and open-source projects that made this possible

## 📞 Support

For support, email support@aimtechnologies.com or open an issue in the repository.

---

**Made with ❤️ by AIM Technologies**
