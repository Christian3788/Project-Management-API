import { Router } from 'express';
import { createTask, listProjectTasks, patchTask } from '../controllers/task.controller';
import { jwtAuth } from '../middleware/auth';

const projectTaskRouter = Router();
projectTaskRouter.use(jwtAuth);
projectTaskRouter.get('/:id/tasks', listProjectTasks);
projectTaskRouter.post('/:id/tasks', createTask);

const taskRouter = Router();
taskRouter.use(jwtAuth);
taskRouter.patch('/:id', patchTask);

export { projectTaskRouter, taskRouter };
