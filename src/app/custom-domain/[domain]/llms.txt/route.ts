import { admin } from '@/lib/firebase-admin';
import { getServicesForNiche } from '@/lib/constants/services';
import { getBrandsForNiche } from '@/lib/constants/brands';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ domain: string }> }
) {
  const { domain } = await params;
  if (!domain) return new Response('Missing domain', { status: 400 });

  const cleanDomain = domain.toLowerCase().trim().replace(/:\d+$/, '');
  const db = admin.firestore();

  let businessProfileId: string | null = null;
  try {
    const snap = await db
      .collectionGroup('customDomains')
      .where('id', '==', cleanDomain)
      .limit(1)
      .get();
    if (!snap.empty) {
      businessProfileId = snap.docs[0].data().businessProfileId;
    }
  } catch (error) {
    console.error('[llms-txt] lookup error:', error);
    return new Response('Lookup error', { status: 500 });
  }

  if (!businessProfileId) {
    return new Response('Not found', { status: 404 });
  }

  const profileDoc = await db.collection('businessProfiles').doc(businessProfileId).get();
  if (!profileDoc.exists) {
    return new Response('Not found', { status: 404 });
  }

  const profile = profileDoc.data() || {};
  const companyName = profile.businessName || cleanDomain;
  const service = profile.service || 'Local Services';
  const city = profile.targetCity || 'Local Area';
  const baseUrl = `https://${cleanDomain}`;

  const services = getServicesForNiche(service);
  const brands = getBrandsForNiche(service);

  const blogsSnap = await db
    .collection('businessProfiles')
    .doc(businessProfileId)
    .collection('blogs')
    .where('seoIndexed', '==', true)
    .get();
  const curatedBlogs = blogsSnap.docs.map(d => d.data());

  const lines: string[] = [
    `# ${companyName}`,
    '',
    `> ${companyName} provides professional ${service.toLowerCase()} in ${city}.`,
    '',
    '## Core Pages',
    `- [Homepage](${baseUrl}): Overview of ${service.toLowerCase()} in ${city}`,
    `- [Articles & Guides](${baseUrl}/blog): Local guides and troubleshooting advice`,
  ];

  if (services.length > 0) {
    lines.push('', '## Services');
    for (const s of services) {
      lines.push(`- [${s.name}](${baseUrl}/services/${s.slug}): ${s.description}`);
    }
  }

  if (brands.length > 0) {
    lines.push('', '## Brands Serviced');
    for (const b of brands) {
      lines.push(`- [${b.name} Repair](${baseUrl}/brands/${b.slug})`);
    }
  }

  if (curatedBlogs.length > 0) {
    lines.push('', '## Featured Local Guides');
    for (const post of curatedBlogs) {
      lines.push(`- [${post.title}](${baseUrl}/blog/${post.slug}): ${post.excerpt || ''}`);
    }
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=600',
    },
  });
}
