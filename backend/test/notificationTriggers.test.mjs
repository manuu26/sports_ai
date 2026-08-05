import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('community comments create notification records for post owners', () => {
  const controller = read('../src/controllers/communityController.ts');

  assert.match(controller, /import \{ createNotification \} from '\.\.\/notificationService\.js';/);
  assert.match(controller, /await createNotification\(\{/);
  assert.match(controller, /type: 'comment'/);
  assert.match(controller, /userId: post\.userId\.toString\(\)/);
});

test('badge awards trigger badge notifications', () => {
  const service = read('../src/badgeService.ts');

  assert.match(service, /import \{ notifyOnBadge \} from '\.\/notificationService\.js';/);
  assert.match(service, /notifyOnBadge\(userId, badge\.name, badge\._id\.toString\(\)\)/);
});

test('ranking changes trigger ranking notifications', () => {
  const service = read('../src/rankingService.ts');
  const videoController = read('../src/controllers/videoController.ts');

  assert.match(service, /import \{ notifyOnRankChange \} from '\.\/notificationService\.js';/);
  assert.match(service, /await notifyOnRankChange\(/);
  assert.match(videoController, /await notifyOnRankChange\(/);
});

test('notification API routes are mounted', () => {
  const server = read('../src/server.ts');
  const routes = read('../src/routes/notificationRoutes.ts');

  assert.match(server, /app\.use\('\/api\/notifications', notificationRoutes\)/);
  assert.match(routes, /router\.get\('\/', notificationController\.getNotifications\)/);
  assert.match(routes, /router\.put\('\/read-all', notificationController\.markAllNotificationsAsRead\)/);
  assert.match(routes, /router\.put\('\/:notificationId\/read', notificationController\.markNotificationAsRead\)/);
});
