import { NextRequest, NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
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

interface RouteParams {
  params: Promise<{ id: string }>
}

// PATCH - Approve or reject a product request
export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    const decoded = verifyToken(request);
    
    if (!decoded || decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body; // 'approve' or 'reject'

    if (!action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action. Use "approve" or "reject"' }, { status: 400 });
    }

    // Get the request with product info
    const productRequest = await prisma.productRequest.findUnique({
      where: { id },
      include: {
        product: true,
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!productRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (productRequest.status !== 'PENDING') {
      return NextResponse.json({ error: 'Request has already been processed' }, { status: 400 });
    }

    // Process the request in a transaction
    const result = await prisma.$transaction(async (tx) => {
      if (action === 'approve') {
        // Approve: reduce product quantity and reserved quantity
        await tx.product.update({
          where: { id: productRequest.productId },
          data: {
            quantity: {
              decrement: productRequest.quantity,
            },
            reservedQty: {
              decrement: productRequest.quantity,
            },
          },
        });

        // Update request status
        const updatedRequest = await tx.productRequest.update({
          where: { id },
          data: {
            status: 'APPROVED',
            approvedAt: new Date(),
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
        });

        return updatedRequest;
      } else {
        // Reject: only reduce reserved quantity (return stock to available)
        await tx.product.update({
          where: { id: productRequest.productId },
          data: {
            reservedQty: {
              decrement: productRequest.quantity,
            },
          },
        });

        // Update request status
        const updatedRequest = await tx.productRequest.update({
          where: { id },
          data: {
            status: 'REJECTED',
            rejectedAt: new Date(),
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
        });

        return updatedRequest;
      }
    });

    return NextResponse.json({ 
      message: `Request ${action}d successfully`,
      request: result 
    });
  } catch (error) {
    console.error('Error processing request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
