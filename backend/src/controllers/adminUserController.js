import * as userService from '../services/userService.js';

export async function listUsers(_req, res, next) {
  try {
    const users = await userService.listUsers();
    res.status(200).json({ data: users });
  } catch (error) {
    next(error);
  }
}

export async function createUser(req, res, next) {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req, res, next) {
  try {
    const user = await userService.updateUser(req.params.userId, req.body);
    res.status(200).json({ data: user });
  } catch (error) {
    next(error);
  }
}
