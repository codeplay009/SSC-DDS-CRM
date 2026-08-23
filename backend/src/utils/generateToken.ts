import jwt from 'jsonwebtoken';

const generateToken = (id: string, role: 'member' | 'admin'): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  
  return jwt.sign({ id, role }, secret, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '30d') as any,
  });
};

export default generateToken;
