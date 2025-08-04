# Copilot Instructions - Quality Control Website

<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

## Project Overview

This is a Quality Control (QC) website built with Next.js, TypeScript, and Tailwind CSS. The application features:

1. **Authentication System**:

   - Login with email and phone number
   - Two user types: User and Admin

2. **Product Management CRUD**:
   - Product Name (Nama Barang)
   - Product Code/ID (Kode/ID Barang)
   - Quantity (Kuantity/Jumlah Barang)
   - Product Image Upload (from gallery and camera)

## Coding Guidelines

- Use TypeScript for type safety
- Follow Next.js App Router patterns
- Use Tailwind CSS for styling
- Implement responsive design
- Follow React best practices
- Use proper error handling
- Implement proper authentication and authorization
- Use proper file structure and organization

## Database Schema

- Users table: id, email, phone, password, role (user/admin), created_at, updated_at
- Products table: id, name, code, quantity, image_url, created_by, created_at, updated_at

## Authentication

- Support both email and phone number login
- Role-based access control (User/Admin)
- Protected routes implementation

## File Upload

- Support image upload from gallery
- Support camera capture for images
- Proper file validation and storage
