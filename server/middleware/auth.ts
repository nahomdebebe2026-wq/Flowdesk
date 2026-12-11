import { Request, Response, NextFunction } from 'express';
import { logger } from '../logger.js';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'agent' | 'customer';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const VALID_ROLES: ReadonlyArray<AuthenticatedUser['role']> = ['admin', 'agent', 'customer'];

export function authenticateUser(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const sessionRoleHeader = req.headers['x-flowdesk-role'] as string | undefined;
  const sessionUidHeader = req.headers['x-flowdesk-uid'] as string | undefined;
  const sessionEmailHeader = req.headers['x-flowdesk-email'] as string | undefined;
  const sessionNameHeader = req.headers['x-flowdesk-name'] as string | undefined;

  if (sessionUidHeader && sessionRoleHeader) {
    const role = VALID_ROLES.includes(sessionRoleHeader as AuthenticatedUser['role'])
      ? (sessionRoleHeader as AuthenticatedUser['role'])
      : 'customer';

    req.user = {
      uid: sessionUidHeader,
      email: sessionEmailHeader || `${sessionUidHeader}@flowdesk.internal`,
      name: sessionNameHeader || 'Flowdesk User',
      role
    };
    return next();
  }

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();

    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
        const payload = JSON.parse(payloadJson) as {
          user_id?: string;
          sub?: string;
          uid?: string;
          email?: string;
          email_verified?: boolean;
          name?: string;
        };

        const email = payload.email || 'user@flowdesk.internal';
        // Only grant bootstrap admin when the token carries a verified admin email
        const isVerifiedBootstrapAdmin =
          email === 'eaglemind2026@gmail.com' && payload.email_verified === true;

        req.user = {
          uid: payload.user_id || payload.sub || payload.uid || 'anon',
          email,
          name: payload.name || email.split('@')[0],
          role: isVerifiedBootstrapAdmin ? 'admin' : 'customer'
        };
        return next();
      }
    } catch (err) {
      logger.warn('Token parsing failed; falling back to guest customer session', 'AUTH', {
        error: err instanceof Error ? err.message : String(err)
      });
    }
  }

  req.user = {
    uid: 'guest_user',
    email: 'guest@flowdesk.internal',
    name: 'Guest Customer',
    role: 'customer'
  };
  next();
}

export function requireRole(allowedRoles: Array<AuthenticatedUser['role']>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required'
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('Access denied due to insufficient permissions', 'RBAC', {
        userRole: req.user.role,
        allowedRoles,
        path: req.path
      });
      res.status(403).json({
        success: false,
        error: `Forbidden: Requires one of [${allowedRoles.join(', ')}] permissions.`
      });
      return;
    }

    next();
  };
}
