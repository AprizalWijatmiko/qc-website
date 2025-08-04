import { NextRequest, NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';

function verifyToken(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  
  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; role: string };
    return decoded;
  } catch {
    return null;
  }
}

// GET - Get all product requests (admin) or user's own requests
export async function GET(request: NextRequest) {
  try {
    const decoded = verifyToken(request);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const userOnly = url.searchParams.get('userOnly') === 'true';

    let requests;

    if (userOnly || decoded.role !== 'ADMIN') {
      // User can only see their own requests
      requests = await prisma.productRequest.findMany({
        where: {
          userId: decoded.userId,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              code: true,
              category: true,
              quantity: true,
              reservedQty: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: {
          requestedAt: 'desc',
        },
      });
    } else {
      // Admin can see all requests
      requests = await prisma.productRequest.findMany({
        include: {
          product: {
            select: {
              id: true,
              name: true,
              code: true,
              category: true,
              quantity: true,
              reservedQty: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: {
          requestedAt: 'desc',
        },
      });
    }

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('Error fetching requests:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Create new product request
export async function POST(request: NextRequest) {
  try {
    const decoded = verifyToken(request);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only regular users can make requests
    if (decoded.role === 'ADMIN') {
      return NextResponse.json({ error: 'Admins cannot make product requests' }, { status: 403 });
    }

    const body = await request.json();
    const { productId, quantity, notes } = body;

    if (!productId || !quantity || quantity <= 0) {
      return NextResponse.json({ error: 'Product ID and valid quantity are required' }, { status: 400 });
    }

    // Check if product exists and is not archived
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || product.isArchived) {
      return NextResponse.json({ error: 'Product not found or archived' }, { status: 404 });
    }

    // Check if enough stock is available
    const availableQty = product.quantity - product.reservedQty;
    if (quantity > availableQty) {
      return NextResponse.json({ 
        error: `Not enough stock. Available: ${availableQty}, Requested: ${quantity}` 
      }, { status: 400 });
    }

    // Create request and update reserved quantity in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the request
      const productRequest = await tx.productRequest.create({
        data: {
          productId,
          userId: decoded.userId,
          quantity,
          notes: notes?.trim() || null,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              code: true,
              category: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      // Update reserved quantity
      await tx.product.update({
        where: { id: productId },
        data: {
          reservedQty: {
            increment: quantity,
          },
        },
      });

      return productRequest;
    });

    return NextResponse.json({ 
      message: 'Product request created successfully',
      request: result 
    });
  } catch (error) {
    console.error('Error creating request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
