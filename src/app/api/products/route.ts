import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'

// Utility function untuk generate product code
function generateProductCode(): string {
  const timestamp = Date.now().toString().slice(-6)
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `QC${timestamp}${random}`
}

export async function GET(request: NextRequest) {
  try {
    // Get token from cookies (same as auth/me)
    const token = request.cookies.get('token')?.value
    
    console.log('API /products - Cookie token:', token ? 'Token exists' : 'No token')

    if (!token) {
      console.log('API /products - No token provided')
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify token
    const payload = verifyToken(token)
    console.log('API /products - Token verification:', payload ? 'Valid' : 'Invalid')
    
    if (!payload) {
      console.log('API /products - Invalid token')
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    // Get products (exclude archived ones for regular users, include all for admins)
    const user = await prisma.user.findUnique({
      where: { id: payload.userId as string }
    })

    const products = await prisma.product.findMany({
      where: user?.role === 'ADMIN' ? {} : { isArchived: false },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    console.log('API /products - Found products count:', products.length);
    console.log('API /products - First product:', products[0] ? products[0].name : 'None');

    return NextResponse.json(products)
  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get token from cookie
    const token = request.cookies.get('token')?.value

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify token
    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: payload.userId as string }
    })

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const formData = await request.formData()
    const name = formData.get('name') as string
    const category = formData.get('category') as string
    const quantity = parseInt(formData.get('quantity') as string)
    const description = formData.get('description') as string
    const imageFile = formData.get('image') as File | null

    if (!name || !category || !quantity) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Generate unique product code
    let code = generateProductCode()
    while (await prisma.product.findUnique({ where: { code } })) {
      code = generateProductCode()
    }

    let imageUrl = null
    if (imageFile && imageFile.size > 0) {
      try {
        // Create uploads directory if it doesn't exist
        const uploadsDir = join(process.cwd(), 'public', 'uploads')
        await mkdir(uploadsDir, { recursive: true })

        // Generate unique filename
        const fileExtension = imageFile.name.split('.').pop()
        const fileName = `${uuidv4()}.${fileExtension}`
        const filePath = join(uploadsDir, fileName)

        // Save file
        const bytes = await imageFile.arrayBuffer()
        const buffer = Buffer.from(bytes)
        await writeFile(filePath, buffer)

        imageUrl = fileName
      } catch (error) {
        console.error('Error saving image:', error)
        return NextResponse.json(
          { error: 'Failed to save image' },
          { status: 500 }
        )
      }
    }

    // Create product
    const product = await prisma.product.create({
      data: {
        name,
        code,
        category,
        quantity,
        description: description || null,
        imageUrl,
        createdBy: payload.userId as string,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            role: true
          }
        }
      }
    })

    return NextResponse.json(product, { status: 201 })
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
