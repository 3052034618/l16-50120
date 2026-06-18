/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import studentsRoutes from './routes/students.js'
import evaluationsRoutes from './routes/evaluations.js'
import achievementsRoutes from './routes/achievements.js'
import reportsRoutes from './routes/reports.js'
import messagesRoutes from './routes/messages.js'
import adminRoutes from './routes/admin.js'
import reviewFeedbackRoutes from './routes/review-feedback.js'
import trendsRoutes from './routes/trends.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/students', studentsRoutes)
app.use('/api/evaluations', evaluationsRoutes)
app.use('/api/achievements', achievementsRoutes)
app.use('/api/reports', reportsRoutes)
app.use('/api/messages', messagesRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/review-feedback', reviewFeedbackRoutes)
app.use('/api/trends', trendsRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
