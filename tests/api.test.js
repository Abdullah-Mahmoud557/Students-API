// Integration tests for authentication and role-based access.
// The Mongoose models are mocked, so no database is needed to run them.
process.env.JWT_SECRET_KEY = 'test-secret';

jest.mock('../models/user.model');
jest.mock('../models/student.model');

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const app = require('../app');
const User = require('../models/user.model');
const Student = require('../models/student.model');

const tokenFor = (role) => jwt.sign({ id: 'u1', email: 'a@b.com', role }, process.env.JWT_SECRET_KEY);

beforeEach(() => jest.clearAllMocks());

describe('POST /api/user/auth/register', () => {
  test('rejects a weak password and creates no user', async () => {
    const res = await request(app).post('/api/user/auth/register')
      .send({ firstName: 'Ali', secondName: 'Hassan', email: 'ali@test.com', password: '123' });
    expect(res.status).toBe(400);
    expect(User).not.toHaveBeenCalled();
  });

  test('ignores a role sent by the client and never returns the password hash', async () => {
    User.mockImplementation(function (doc) {
      Object.assign(this, doc, { _id: 'new-id', role: 'USER' });
      this.save = jest.fn().mockResolvedValue(this);
    });
    const res = await request(app).post('/api/user/auth/register')
      .send({ firstName: 'Ali', secondName: 'Hassan', email: 'ali@test.com', password: 'Str0ng!Pass', role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(User.mock.calls[0][0].role).toBeUndefined();
    expect(res.body.data.role).toBe('USER');
    expect(res.body.data.password).toBeUndefined();
  });
});

describe('POST /api/user/auth/login', () => {
  test('returns 401 with a generic message for a wrong password', async () => {
    const hash = await bcrypt.hash('Right!Pass1', 4);
    User.findOne.mockResolvedValue({ email: 'ali@test.com', password: hash, save: jest.fn() });
    const res = await request(app).post('/api/user/auth/login')
      .send({ email: 'ali@test.com', password: 'Wrong!Pass1' });
    expect(res.status).toBe(401);
    expect(res.body.data).toBe('invalid email or password');
  });

  test('returns the same message for an unknown email', async () => {
    User.findOne.mockResolvedValue(null);
    const res = await request(app).post('/api/user/auth/login')
      .send({ email: 'nobody@test.com', password: 'Any!Pass12' });
    expect(res.status).toBe(401);
    expect(res.body.data).toBe('invalid email or password');
  });
});

describe('Role-based access on /api/student', () => {
  test('requires a token', async () => {
    const res = await request(app).get('/api/student');
    expect(res.status).toBe(401);
  });

  test('blocks a USER from creating a student', async () => {
    const res = await request(app).post('/api/student')
      .set('Authorization', `Bearer ${tokenFor('USER')}`)
      .send({ firstName: 'Sara', lastName: 'Adel', email: 'sara@test.com' });
    expect(res.status).toBe(403);
    expect(Student).not.toHaveBeenCalled();
  });

  test('blocks a USER from deleting a student', async () => {
    const res = await request(app).delete('/api/student/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${tokenFor('USER')}`);
    expect(res.status).toBe(403);
    expect(Student.findByIdAndDelete).not.toHaveBeenCalled();
  });

  test('lets an ADMIN delete a student', async () => {
    Student.findByIdAndDelete.mockResolvedValue({ _id: '507f1f77bcf86cd799439011' });
    const res = await request(app).delete('/api/student/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${tokenFor('ADMIN')}`);
    expect(res.status).toBe(200);
  });

  test('lets a USER list students with pagination', async () => {
    const limit = jest.fn().mockResolvedValue([{ firstName: 'Sara' }]);
    const skip = jest.fn().mockReturnValue({ limit });
    Student.find.mockReturnValue({ skip });
    const res = await request(app).get('/api/student?limit=5&page=2')
      .set('Authorization', `Bearer ${tokenFor('USER')}`);
    expect(res.status).toBe(200);
    expect(skip).toHaveBeenCalledWith(5);
    expect(limit).toHaveBeenCalledWith(5);
  });
});
