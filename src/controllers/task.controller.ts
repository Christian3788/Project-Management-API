import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Project } from '../models/Project';
import { Task, TaskStatus } from '../models/Task';
import { User } from '../models/User';

interface AuthRequest extends Request {
  user?: User;
}

export const listProjectTasks = async (req: AuthRequest, res: Response) => {
  const projectRepository = AppDataSource.getRepository(Project);
  const project = await projectRepository.findOne({
    where: { id: req.params.id },
    relations: ['owner'],
  });

  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (req.user?.role !== 'Admin' && project.owner.id !== req.user?.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const taskRepository = AppDataSource.getRepository(Task);
  const tasks = await taskRepository.find({
    where: { project: { id: project.id } },
    relations: ['assignedTo'],
  });

  return res.json(tasks);
};

export const createTask = async (req: AuthRequest, res: Response) => {
  const { title, description, assignedToId, dueDate } = req.body;
  if (!title) return res.status(400).json({ message: 'Task title is required.' });

  const projectRepository = AppDataSource.getRepository(Project);
  const project = await projectRepository.findOne({
    where: { id: req.params.id },
    relations: ['owner'],
  });

  if (!project) return res.status(404).json({ message: 'Project not found.' });
  if (req.user?.role !== 'Admin' && project.owner.id !== req.user?.id) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const taskRepository = AppDataSource.getRepository(Task);
  const task = taskRepository.create({
    title,
    description,
    project,
    dueDate: dueDate ? new Date(dueDate) : undefined,
  });

  if (assignedToId) {
    const userRepository = AppDataSource.getRepository(User);
    const assignedUser = await userRepository.findOneBy({ id: assignedToId });
    if (assignedUser) task.assignedTo = assignedUser;
  }

  await taskRepository.save(task);
  return res.status(201).json(task);
};

export const patchTask = async (req: AuthRequest, res: Response) => {
  const taskRepository = AppDataSource.getRepository(Task);
  const task = await taskRepository.findOne({
    where: { id: req.params.id },
    relations: ['assignedTo'],
  });

  if (!task) return res.status(404).json({ message: 'Task not found.' });
  if (task.assignedTo?.id !== req.user?.id && req.user?.role !== 'Admin') {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  const { status, assignedToId } = req.body;
  if (status) {
    if (!['Todo', 'In_Progress', 'Done'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }
    task.status = status as TaskStatus;
  }

  if (assignedToId) {
    const userRepository = AppDataSource.getRepository(User);
    const assignedUser = await userRepository.findOneBy({ id: assignedToId });
    if (!assignedUser) return res.status(400).json({ message: 'Invalid assignee.' });
    task.assignedTo = assignedUser;
  }

  await taskRepository.save(task);
  return res.json(task);
};
