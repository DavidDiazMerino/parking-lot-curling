import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import { createPost } from '../core/post';

export const scheduler = new Hono();

/**
 * Fires once a day (cron in devvit.json): publishes the new round's post so
 * every day has a fresh match thread.
 */
scheduler.post('/daily-post', async (c) => {
  try {
    const post = await createPost();
    console.log(`daily post created: ${post.id} in ${context.subredditName}`);
    return c.json({ status: 'success', postId: post.id }, 200);
  } catch (error) {
    console.error('daily post failed:', error);
    return c.json({ status: 'error' }, 500);
  }
});
