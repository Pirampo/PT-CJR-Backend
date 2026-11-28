import type { INestApplication } from '@nestjs/common';
import { static as serveStatic } from 'express';
import { join } from 'node:path';

export function configurarUploads(app: INestApplication) {
  app.use(
    '/uploads',
    serveStatic(join(process.cwd(), 'uploads'), {
      dotfiles: 'deny',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );
}
