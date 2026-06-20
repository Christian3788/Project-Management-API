import { Router } from 'express';
import { createProject, deleteProject, getProject, listProjects, updateProject } from '../controllers/project.controller';
import { jwtAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';

const router = Router();

router.use(jwtAuth);

router.get('/', listProjects);
router.post('/', requireRole('Manager', 'Admin'), createProject);
router.get('/:id', getProject);
router.put('/:id', requireRole('Manager', 'Admin'), updateProject);
router.delete('/:id', requireRole('Admin'), deleteProject);

export { router as projectRouter };
