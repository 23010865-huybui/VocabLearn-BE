import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { cleanName, nameKey } from '../../database/display-names';
import { resetDelivery } from './reset-mail';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { hash, compare } from 'bcryptjs';
import type { Response } from 'express';
import { Database } from '../../database/database.module';

const week = 7 * 86400000;
const access = 900000;
const options = () => ({
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});
function cookie(raw: string | undefined, name: string) {
  return raw
    ?.split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(name + '='))
    ?.slice(name.length + 1);
}
function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
function validatePassword(password: unknown): asserts password is string {
  if (
    typeof password !== 'string' ||
    password.trim().length < 8 ||
    Buffer.byteLength(password) > 72
  )
    throw new BadRequestException('Invalid password');
}
function credentials(input: Record<string, unknown>) {
  const email =
    typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = input?.password;
  if (
    email.length > 254 ||
    !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.split('@').length !== 2
  )
    throw new BadRequestException();
  validatePassword(password);
  return { email, password };
}
function profile(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: String(row.display_name),
    role: String(row.role),
  };
}
const selectUser =
  'SELECT u.id,u.email,u.display_name,u.role,s.id AS sid FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE u.locked=0 AND s.expires_at>? AND ';
@Injectable()
export class AuthService {
  constructor(
    private readonly db: Database,
    private readonly jwt: JwtService,
  ) {}
  async register(input: Record<string, unknown>, res: Response) {
    const { email, password } = credentials(input);
    const name =
      typeof input.displayName === 'string' ? cleanName(input.displayName) : '';
    if (!name || name.length > 100 || 'role' in input)
      throw new BadRequestException();
    const id = randomUUID();
    try {
      await this.db.run(
        'INSERT INTO users(id,email,display_name,display_name_key,password_hash,created_at) VALUES (?,?,?,?,?,?)',
        [id, email, name, nameKey(name), await hash(password, 12), Date.now()],
      );
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      const [duplicate] = await this.db.rows(
        'SELECT id FROM users WHERE email=?',
        [email],
      );
      throw new ConflictException({
        code: duplicate ? 'EMAIL_TAKEN' : 'DISPLAY_NAME_TAKEN',
      });
    }
    return this.start({ id, email, displayName: name, role: 'user' }, res);
  }
  async login(input: Record<string, unknown>, res: Response) {
    const { email, password } = credentials(input);
    const [row] = await this.db.rows('SELECT * FROM users WHERE email=?', [
      email,
    ]);
    if (
      !row ||
      row.locked ||
      !(await compare(password, String(row.password_hash)))
    )
      throw new UnauthorizedException();
    return this.start(profile(row), res, String(row.password_hash));
  }

  async changePassword(raw: string, old: unknown, password: unknown) {
    const user = await this.current(raw);
    if (!user) throw new UnauthorizedException();
    validatePassword(password);
    const [row] = await this.db.rows(
      'SELECT password_hash FROM users WHERE id=?',
      [user.id],
    );
    if (
      typeof old !== 'string' ||
      old === password ||
      !(await compare(old, String(row.password_hash)))
    )
      throw new BadRequestException();
    if (
      !(await this.db.run(
        'UPDATE users SET password_hash=? WHERE id=? AND password_hash=? AND locked=0',
        [await hash(password, 12), user.id, String(row.password_hash)],
      ))
    )
      throw new ConflictException();
    await this.db.run('DELETE FROM auth_sessions WHERE user_id=?', [user.id]);
    await this.db.run('DELETE FROM password_resets WHERE user_id=?', [user.id]);
  }
  async forgot(value: unknown) {
    const deliver = resetDelivery();
    const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
    const [user] = await this.db.rows(
      'SELECT id,email FROM users WHERE email=?',
      [email.slice(0, 255)],
    );
    if (user && email.length <= 254) {
      const token = randomBytes(32).toString('hex');
      await this.db.saveReset(
        String(user.id),
        digest(token),
        Date.now() + access,
      );
      void deliver(String(user.email), token).catch(() => {
        console.error('Password reset delivery failed');
      });
    }
    return { accepted: true };
  }
  async reset(token: unknown, password: unknown) {
    validatePassword(password);
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
      throw new BadRequestException();
    const key = digest(token);
    const [row] = await this.db.rows(
      'SELECT user_id FROM password_resets WHERE token_hash=? AND expires_at>?',
      [key, Date.now()],
    );
    if (
      !row ||
      !(await this.db.consumeReset(
        String(row.user_id),
        key,
        await hash(password, 12),
      ))
    )
      throw new BadRequestException();
  }
  private issue(sid: string, res: Response) {
    res.cookie('vl_access', this.jwt.sign({ sid }, { expiresIn: '15m' }), {
      ...options(),
      maxAge: access,
    });
  }
  private async start(
    user: ReturnType<typeof profile>,
    res: Response,
    expectedHash?: string,
  ) {
    const token = randomBytes(32).toString('hex'),
      sid = randomUUID();
    await this.db.run('DELETE FROM auth_sessions WHERE expires_at<=?', [
      Date.now(),
    ]);
    const created = await this.db.run(
      'INSERT INTO auth_sessions(id,user_id,token_hash,expires_at) SELECT ?,id,?,? FROM users WHERE locked=0 AND id=?' +
        (expectedHash ? ' AND password_hash=?' : ''),
      [
        sid,
        digest(token),
        Date.now() + week,
        user.id,
        ...(expectedHash ? [expectedHash] : []),
      ],
    );
    if (!created) throw new UnauthorizedException();
    this.issue(sid, res);
    res.cookie('vl_refresh', token, { ...options(), maxAge: week });
    return user;
  }
  async current(raw?: string) {
    const token = cookie(raw, 'vl_access');
    if (!token) {
      if (cookie(raw, 'vl_refresh')) throw new UnauthorizedException();
      return null;
    }
    let sid: string;
    try {
      sid = this.jwt.verify<{ sid: string }>(token, {
        algorithms: ['HS256'],
      }).sid;
    } catch {
      throw new UnauthorizedException();
    }
    const [row] = await this.db.rows(selectUser + 's.id=?', [Date.now(), sid]);
    if (!row) throw new UnauthorizedException();
    return profile(row);
  }

  async myProfile(raw: string) {
    const user = await this.current(raw);
    if (!user) return null;
    const [row] = await this.db.rows(
      'SELECT birth_date,avatar_rgba,phone,gender,hometown FROM users WHERE id=? AND locked=0',
      [user.id],
    );
    if (!row) throw new UnauthorizedException();
    return {
      ...user,
      birthDate: row.birth_date,
      avatar: row.avatar_rgba,
      phone: row.phone,
      gender: row.gender,
      hometown: row.hometown,
    };
  }
  async updateProfile(raw: string, input: Record<string, unknown>) {
    const user = await this.current(raw);
    if (!user) throw new UnauthorizedException();
    if (
      !input ||
      typeof input !== 'object' ||
      !Object.keys(input).length ||
      Object.keys(input).some(
        (k) =>
          ![
            'displayName',
            'birthDate',
            'avatar',
            'phone',
            'gender',
            'hometown',
          ].includes(k),
      )
    )
      throw new BadRequestException();
    const fields: string[] = [];
    const values: (string | null)[] = [];
    if ('displayName' in input) {
      const name =
        typeof input.displayName === 'string'
          ? cleanName(input.displayName)
          : '';
      if (!name || name.length > 100) throw new BadRequestException();
      fields.push('display_name=?', 'display_name_key=?');
      values.push(name, nameKey(name));
    }

    if ('phone' in input) {
      const value = input.phone;
      if (value !== null && typeof value !== 'string')
        throw new BadRequestException({ code: 'INVALID_PHONE' });
      const phone = value?.trim().replace(/[ ().-]/g, '') || null;
      if (
        (value?.trim() && !phone) ||
        (phone && !/^(?:0[1-9][0-9]{8,9}|[+][1-9][0-9]{7,14})$/.test(phone))
      )
        throw new BadRequestException({ code: 'INVALID_PHONE' });
      fields.push('phone=?');
      values.push(phone);
    }
    if ('gender' in input) {
      const gender = input.gender;
      if (
        gender !== null &&
        (typeof gender !== 'string' ||
          !['male', 'female', 'other', 'undisclosed'].includes(gender))
      )
        throw new BadRequestException({ code: 'INVALID_GENDER' });
      fields.push('gender=?');
      values.push(gender);
    }
    if ('hometown' in input) {
      const value = input.hometown;
      if (
        value !== null &&
        (typeof value !== 'string' ||
          value.length > 120 ||
          /[\x00-\x1f]/.test(value))
      )
        throw new BadRequestException({ code: 'INVALID_HOMETOWN' });
      fields.push('hometown=?');
      values.push(value ? cleanName(value) || null : null);
    }
    if ('birthDate' in input) {
      const date = input.birthDate;
      const today = new Date(Date.now() + 7 * 3600000)
        .toISOString()
        .slice(0, 10);
      if (
        date !== null &&
        (typeof date !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          date < '1900-01-01' ||
          date > today ||
          !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date)
      )
        throw new BadRequestException({ code: 'INVALID_DATE' });
      fields.push('birth_date=?');
      values.push(date);
    }
    if ('avatar' in input) {
      // Only 128x128 RGBA pixels. Never store uploaded files or remote URLs.
      const image = input.avatar;
      if (
        image !== null &&
        (typeof image !== 'string' ||
          image.length !== 87384 ||
          Buffer.from(image, 'base64').length !== 128 * 128 * 4 ||
          Buffer.from(image, 'base64').toString('base64') !== image)
      )
        throw new BadRequestException({ code: 'INVALID_AVATAR' });
      fields.push('avatar_rgba=?');
      values.push(image);
    }
    try {
      await this.db.run(
        'UPDATE users SET ' + fields.join(',') + ' WHERE id=? AND locked=0',
        [...values, user.id],
      );
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      throw new ConflictException({ code: 'DISPLAY_NAME_TAKEN' });
    }
    return { user: await this.myProfile(raw) };
  }
  async refresh(raw: string, res: Response) {
    const token = cookie(raw, 'vl_refresh');
    if (!token) throw new UnauthorizedException();
    const [row] = await this.db.rows(selectUser + 's.token_hash=?', [
      Date.now(),
      digest(token),
    ]);
    if (!row) throw new UnauthorizedException();
    this.issue(String(row.sid), res);
    return profile(row);
  }
  async summary() {
    const [row] = await this.db.rows('SELECT COUNT(*) AS total FROM users');
    return { users: Number(row.total) };
  }
  async logout(raw: string, res: Response) {
    const token = cookie(raw, 'vl_refresh');
    if (token)
      await this.db.run('DELETE FROM auth_sessions WHERE token_hash=?', [
        digest(token),
      ]);
    res.clearCookie('vl_access', options());
    res.clearCookie('vl_refresh', options());
  }
}
