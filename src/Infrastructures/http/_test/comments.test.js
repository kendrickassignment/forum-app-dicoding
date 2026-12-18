import request from 'supertest';
import pool from '../../database/postgres/pool.js';
import UsersTableTestHelper from '../../../../tests/UsersTableTestHelper.js';
import AuthenticationsTableTestHelper from '../../../../tests/AuthenticationsTableTestHelper.js';
import ThreadsTableTestHelper from '../../../../tests/ThreadsTableTestHelper.js';
import CommentsTableTestHelper from '../../../../tests/CommentsTableTestHelper.js';
import RepliesTableTestHelper from '../../../../tests/RepliesTableTestHelper.js';
import container from '../../container.js';
import createServer from '../createServer.js';

describe('HTTP server - comments', () => {
  afterEach(async () => {
    await RepliesTableTestHelper.cleanTable();
    await CommentsTableTestHelper.cleanTable();
    await ThreadsTableTestHelper.cleanTable();
    await AuthenticationsTableTestHelper.cleanTable();
    await UsersTableTestHelper.cleanTable();
  });

  afterAll(async () => {
    await pool.end();
  });

  const getAccessToken = async (app, username = 'dicoding') => {
    const userPayload = {
      username,
      password: 'secret',
      fullname: 'Dicoding Indonesia',
    };

    await request(app).post('/users').send(userPayload);

    const response = await request(app).post('/authentications').send({
      username: userPayload.username,
      password: userPayload.password,
    });

    return response.body.data.accessToken;
  };

  it('counts independent likes and toggles them off', async () => {
    const app = await createServer(container);
    const first = await getAccessToken(app);
    const second = await getAccessToken(app, 'second');
    await UsersTableTestHelper.addUser({ username: 'author' });
    await ThreadsTableTestHelper.addThread({});
    await CommentsTableTestHelper.addComment({});
    const path = '/threads/thread-123/comments/comment-123/likes';
    await request(app).put(path).expect(401);
    await request(app).put(path).set('Authorization', 'Bearer bad').expect(401);
    for (const [token, count] of [[first, 1], [second, 2], [first, 1], [second, 0]]) {
      await request(app).put(path).set('Authorization', `Bearer ${  token}`)
        .expect(200, { status: 'success' });
      const response = await request(app).get('/threads/thread-123').expect(200);
      expect(response.body.data.thread.comments[0].likeCount).toBe(count);
    }
  });

  it('rejects likes for a comment belonging to another thread', async () => {
    const app = await createServer(container);
    const token = await getAccessToken(app);
    await UsersTableTestHelper.addUser({ username: 'author' });
    await ThreadsTableTestHelper.addThread({});
    await ThreadsTableTestHelper.addThread({ id: 'thread-other' });
    await CommentsTableTestHelper.addComment({});

    await request(app).put('/threads/thread-other/comments/comment-123/likes')
      .set('Authorization', `Bearer ${  token}`).expect(404);
  });

  describe('when POST /threads/:threadId/comments', () => {
    it('should response 201 and persisted comment', async () => {
      const app = await createServer(container);
      const accessToken = await getAccessToken(app);

      const threadResponse = await request(app)
        .post('/threads')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'sebuah thread', body: 'sebuah body thread' });

      const { id: threadId } = threadResponse.body.data.addedThread;

      const response = await request(app)
        .post(`/threads/${threadId}/comments`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'sebuah komentar' });

      expect(response.status).toEqual(201);
      expect(response.body.status).toEqual('success');
      expect(response.body.data.addedComment).toBeDefined();
      expect(response.body.data.addedComment.content).toEqual('sebuah komentar');
    });

    it('should response 404 when thread not found', async () => {
      const app = await createServer(container);
      const accessToken = await getAccessToken(app);

      const response = await request(app)
        .post('/threads/thread-xxx/comments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'sebuah komentar' });

      expect(response.status).toEqual(404);
    });

    it('should response 401 when no authentication', async () => {
      const app = await createServer(container);
      const response = await request(app).post('/threads/thread-123/comments').send({ content: 'sebuah komentar' });
      expect(response.status).toEqual(401);
    });
  });

  describe('when DELETE /threads/:threadId/comments/:commentId', () => {
    it('should response 200 when delete comment correctly', async () => {
      const app = await createServer(container);
      const accessToken = await getAccessToken(app);

      const threadResponse = await request(app)
        .post('/threads')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'sebuah thread', body: 'sebuah body thread' });
      const { id: threadId } = threadResponse.body.data.addedThread;

      const commentResponse = await request(app)
        .post(`/threads/${threadId}/comments`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'sebuah komentar' });
      const { id: commentId } = commentResponse.body.data.addedComment;

      const response = await request(app)
        .delete(`/threads/${threadId}/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toEqual(200);
      expect(response.body.status).toEqual('success');
    });

    it('should response 403 when user is not comment owner', async () => {
      const app = await createServer(container);
      const accessToken = await getAccessToken(app, 'dicoding');
      const accessToken2 = await getAccessToken(app, 'johndoe');

      const threadResponse = await request(app)
        .post('/threads')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'sebuah thread', body: 'sebuah body thread' });
      const { id: threadId } = threadResponse.body.data.addedThread;

      const commentResponse = await request(app)
        .post(`/threads/${threadId}/comments`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ content: 'sebuah komentar' });
      const { id: commentId } = commentResponse.body.data.addedComment;

      const response = await request(app)
        .delete(`/threads/${threadId}/comments/${commentId}`)
        .set('Authorization', `Bearer ${accessToken2}`);

      expect(response.status).toEqual(403);
    });
  });
});
