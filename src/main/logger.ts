import pino from 'pino'
import { app } from 'electron'
import { join } from 'path'

export function createLogger(name: string): pino.Logger {
  return pino({
    name,
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l',
        ignore: 'pid,hostname'
      }
    }
  })
}

export function createFileLogger(name: string): pino.Logger {
  const logPath = join(app.getPath('logs'), 'venix-recon.log')

  return pino({
    name,
    level: 'info',
    transport: {
      target: 'pino-pretty',
      options: {
        destination: logPath,
        mkdir: true,
        translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l',
        ignore: 'pid,hostname'
      }
    }
  })
}
