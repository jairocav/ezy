import {siteOrigin} from '../platform/api';
import {NAV} from '../content/site';
export const prerender = false;
export const GET = ({request}: {request: Request}) => {
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...NAV, {href: '/capelania-atipica'}].map(p=>`<url><loc>${esc(new URL(p.href,siteOrigin(request.url)).href)}</loc></url>`).join('')}</urlset>`,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}});
};