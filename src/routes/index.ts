import { Router } from 'express';
import { authRouter } from './auth.routes';
import { projectRouter } from './project.routes';
import { projectTaskRouter, taskRouter } from './task.routes';

const router = Router();

router.use('/auth', authRouter);
router.use('/projects', projectRouter);
router.use('/projects', projectTaskRouter);
router.use('/tasks', taskRouter);

export { router };
