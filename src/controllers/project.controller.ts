import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Project } from '../models/Project';
import { User } from '../models/User';

interface AuthRequest extends Request {
  user?: User;
}

export const listProjects = async (req: AuthRequest, res: Response) => {
  const projectRepository = AppDataSource.getRepository(Project);
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Number(req.query.limit || 20));

  if (req.user?.role === 'Admin') {
    const [projects, total] = await projectRepository.findAndCount({
      relations: ['owner'],
      skip: (page - 1) * limit,
      take: limit,
    });
    return res.json({ page, limit, total, projects });
  }

  const qb = projectRepository
    .createQueryBuilder('project')
    .leftJoinAndSelect('project.owner', 'owner')
    .leftJoin('project.tasks', 'task')
    .leftJoin('task.assignedTo', 'assignedTo')
    .where('owner.id = :userId', { userId: req.user?.id })
    .orWhere('assignedTo.id = :userId', { userId: req.user?.id })
    .skip((page - 1) * limit)
    .take(limit)
    .distinct(true);

  const [projects, total] = await qb.getManyAndCount();
  return res.json({ page, limit, total, projects });
};

export const createProject = async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: 'Project name is required.' });

  const userRepository = AppDataSource.getRepository(User);
  const owner = await userRepository.findOneBy({ id: req.user!.id });

  const projectRepository = AppDataSource.getRepository(Project);
  const project = projectRepository.create({ name, description, owner: owner! });
  await projectRepository.save(project);

  return res.status(201).json(project);
};

export const getProject = async (req: AuthRequest, res: Response) => {
  const projectRepository = AppDataSource.getRepository(Project);
  const project = await projectRepository.findOne({
    where: { id: req.params.id },
    relations: ['owner', 'tasks', 'tasks.assignedTo'],
  });

  if (!project) return res.status(404).json({ message: 'Project not found.' });
  const canView =
    req.user?.role === 'Admin' ||
    project.owner.id === req.user?.id ||
    project.tasks.some((task) => task.assignedTo?.id === req.user?.id);

  if (!canView) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  return res.json(project);
};

export const updateProject = async (req: AuthRequest, res: Response) => {
  const projectRepository = AppDataSource.getRepository(Project);
  const project = await projectRepository.findOne({
    where: { id: req.params.id },
    relations: ['owner'],
  });

  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (req.user?.role !== 'Admin' && project.owner.id !== req.user?.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const { name, description } = req.body;
  if (name) project.name = name;
  if (description !== undefined) project.description = description;
  await projectRepository.save(project);

  return res.json(project);
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
  const projectRepository = AppDataSource.getRepository(Project);
  const result = await projectRepository.delete({ id: req.params.id });

  if (result.affected === 0) return res.status(404).json({ message: 'Project not found.' });

  return res.status(204).send();
};
