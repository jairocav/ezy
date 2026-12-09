import type {APIRoute} from 'astro';
import {app} from '../../../server/app';

// Explicit route for deployment discovery. Hono remains the only backend:
// authentication, permissions, validation and database access stay in crmRoutes.
export const prerender = false;
export const GET: APIRoute = ({request}) => app.fetch(request);
export const PUT: APIRoute = ({request}) => app.fetch(request);
