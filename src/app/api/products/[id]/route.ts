import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params
    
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

    const product = await prisma.product.findUnique({
      where: { id },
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

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Check if user can view this product (archived products only visible to admin)
    if (product.isArchived && payload.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ product }, { status: 200 })
  } catch (error) {
    console.error('Get product error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params
    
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

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id }
    })

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Check authorization (hanya admin yang bisa update)
    if (payload.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admin can update products' },
        { status: 403 }
      )
    }

    const formData = await request.formData()
    const name = formData.get('name') as string
    const quantity = formData.get('quantity') as string
    const description = formData.get('description') as string
    const image = formData.get('image') as File | null

    let imageUrl = existingProduct.imageUrl

    // Handle image upload if new image is provided
    if (image && image.size > 0) {
      try {
        // Create uploads directory if it doesn't exist
        const uploadsDir = join(process.cwd(), 'public', 'uploads')
        await mkdir(uploadsDir, { recursive: true })

        // Generate unique filename
        const fileExtension = image.name.split('.').pop()
        const fileName = `${uuidv4()}.${fileExtension}`
        const filePath = join(uploadsDir, fileName)

        // Convert image to buffer and save
        const bytes = await image.arrayBuffer()
        const buffer = Buffer.from(bytes)
        await writeFile(filePath, buffer)

        imageUrl = `/uploads/${fileName}`
      } catch (uploadError) {
        console.error('Image upload error:', uploadError)
        return NextResponse.json(
          { error: 'Image upload failed' },
          { status: 500 }
        )
      }
    }

    // Update product (code tidak berubah karena auto-generated)
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(quantity !== undefined && { quantity: parseInt(quantity) }),
        ...(description !== undefined && { description: description || null }),
        ...(imageUrl !== undefined && { imageUrl })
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

    return NextResponse.json(
      { message: 'Product updated successfully', product },
      { status: 200 }
    )
  } catch (error) {
    console.error('Update product error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PATCH - Toggle archive status (restore archived products)
export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params
    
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

    // Hanya admin yang bisa patch produk
    if (payload.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admin can modify products' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { isArchived } = body

    // Update product archive status
    const product = await prisma.product.update({
      where: { id },
      data: { isArchived: isArchived ?? false },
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

    return NextResponse.json({ 
      message: isArchived ? 'Product archived successfully' : 'Product restored successfully', 
      product 
    }, { status: 200 })
  } catch (error) {
    console.error('Update product archive status error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params
    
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
    if (!payload || payload.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id }
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Only allow deletion of archived products
    if (!product.isArchived) {
      return NextResponse.json(
        { error: 'Only archived products can be permanently deleted' },
        { status: 400 }
      )
    }

    // Delete the product permanently
    await prisma.product.delete({
      where: { id }
    })

    return NextResponse.json({ 
      message: 'Product permanently deleted successfully'
    }, { status: 200 })
  } catch (error) {
    console.error('Delete product error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
