// Force reload: prisma client updated
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../utils/prisma';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, firstName, lastName } = req.body;

    // 1. Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'Email is already registered' });
      return;
    }

    // 2. Hash the password for security
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 3. Save the new user to the database
    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: 'CLIENT', // Everyone starts as a standard client
      },
    });

    // 4. Generate the JWT so the user is logged in immediately
    const secret = process.env.JWT_SECRET as string;
    const token = jwt.sign(
      { userId: newUser.id, role: newUser.role },
      secret,
      { expiresIn: '1d' }
    );

    res.status(201).json({ 
      message: 'User registered successfully!', 
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        isSuspended: newUser.isSuspended,
        agentApplicationStatus: null
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
};
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // 1. Check if the user exists in the database
    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { agentApplication: { select: { status: true } } }
    });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    // 2. Compare the typed password with the hashed password
    if (!user.passwordHash) {
      res.status(401).json({ error: 'This account uses Google Sign-In. Please log in with Google.' });
      return;
    }
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    // 3. Generate the JWT (The VIP Wristband)
    // We grab the JWT_SECRET from your .env file
    const secret = process.env.JWT_SECRET as string;
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      secret,
      { expiresIn: '1d' } // Token expires in 1 day
    );

    // 4. Send the token back to the user
    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isSuspended: user.isSuspended,
        agentApplicationStatus: user.agentApplication?.status || null
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to log in' });
  }
};

// 3. Get current user
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { agentApplication: { select: { status: true } } }
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json({
      id: user.id,
      email: user.email,
      role: user.role,
      isSuspended: user.isSuspended,
      agentApplicationStatus: user.agentApplication?.status || null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
};

// 4. Google Auth (Using Google Identity Services)
export const googleAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.body;
    
    if (!token) {
      res.status(400).json({ error: 'Missing Google token' });
      return;
    }

    // Verify the ID token using google-auth-library
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      res.status(400).json({ error: 'Invalid Google token payload' });
      return;
    }

    const email = payload.email;
    const googleId = payload.sub; // Google's unique user ID
    const firstName = payload.given_name || '';
    const lastName = payload.family_name || '';

    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          googleId,
          firstName,
          lastName,
          role: 'CLIENT',
        }
      });
    } else {
      if (!user.googleId) {
        // Link Google ID if user exists but hasn't logged in with Google before
        user = await prisma.user.update({
          where: { email },
          data: { googleId }
        });
      }
    }

    const sessionToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: 'Google login successful',
      token: sessionToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isSuspended: user.isSuspended,
        agentApplicationStatus: null
      }
    });
  } catch (error) {
    console.error('Google verification error:', error);
    res.status(500).json({ error: 'Google auth failed' });
  }
};

// 5. Forgot Password (Mocked)
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      res.status(200).json({ message: 'If that email exists, a reset link was sent.' });
      return;
    }

    const resetToken = 'mock-reset-token-' + Date.now();
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiry }
    });

    await prisma.systemLog.create({
      data: {
        action: 'PASSWORD_RESET_REQUEST',
        details: `User ${user.email} requested a password reset.`,
        userId: user.id
      }
    });

    console.log(`\n\n[MOCK EMAIL SENT TO ${email}]\nClick here to reset password: http://localhost:5173/reset-password?token=${resetToken}\n\n`);

    res.status(200).json({ message: 'If that email exists, a reset link was sent.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to process forgot password' });
  }
};

// 6. Reset Password (Mocked)
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, newPassword } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpiry: { gte: new Date() }
      }
    });

    if (!user) {
      res.status(400).json({ error: 'Invalid or expired reset token' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null
      }
    });

    res.status(200).json({ message: 'Password has been reset successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
};