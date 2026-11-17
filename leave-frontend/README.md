# Leave Management System - Unified Frontend

A complete React.js + Bootstrap single-page application integrating the 3 Spring Boot microservices:
1. **admin-service** (Port 8083): Centralized Authentication (`/api/auth/login`), Admin Dashboard, Employee Management, Manager Assignments, Holidays, Leave Allocations, Audit Logs.
2. **manager-service** (Port 8082): Manager approvals/rejections (`/api/manager/decisions`), Pending leave requests (`/api/manager/leaves/pending`), Notification records.
3. **employee-service** (Port 8081): Leave application, Leave summary/history, Employee profile.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm start
   ```

3. Ensure backend microservices are running on their configured ports (8081, 8082, 8083) or update `.env`.
