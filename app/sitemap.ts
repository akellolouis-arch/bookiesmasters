import { MetadataRoute } from 'next';
import dbConnect from '@/lib/mongoose';
import Fixture from '@/backend/models/Fixture';

export const revalidate = 86400; // Cache sitemap for 24 hours at the Edge

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = 'https://www.bookiesmasters.com';

    // 1. Static Routes
    const staticRoutes: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: new Date(),
            changeFrequency: 'hourly',
            priority: 1,
        },
        {
            url: `${baseUrl}/predictions`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/fixtures`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.8,
        },
    ];

    // 2. Dynamic Dates (next 7 days)
    const dates = [];
    const now = new Date();
    for (let i = 0; i <= 7; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() + i);
        dates.push(d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" }));
    }

    const dateRoutes: MetadataRoute.Sitemap = dates.map((date) => ({
        url: `${baseUrl}/predictions/${date}`,
        lastModified: new Date(),
        changeFrequency: 'daily' as const,
        priority: 0.8,
    })).concat(
        dates.map((date) => ({
            url: `${baseUrl}/fixtures/${date}`,
            lastModified: new Date(),
            changeFrequency: 'daily' as const,
            priority: 0.7,
        }))
    );

    // 3. Active & near-term Matches (Keep crawl budget focused to limit cold SSR hits)
    let matchRoutes: MetadataRoute.Sitemap = [];
    try {
        await dbConnect();

        const future = new Date();
        future.setDate(future.getDate() + 2);
        const past = new Date();
        past.setHours(past.getHours() - 6);

        const fixtures = await Fixture.find({
            "fixture.fixture.date": { $gte: past.toISOString(), $lte: future.toISOString() }
        })
            .select("fixtureId updatedAt")
            .limit(500)
            .lean();

        matchRoutes = fixtures.map((f: any) => ({
            url: `${baseUrl}/prediction/${f.fixtureId}`,
            lastModified: f.updatedAt || new Date(),
            changeFrequency: 'daily',
            priority: 0.7,
        }));

    } catch (error) {
        console.error("Sitemap generation error:", error);
    }

    return [...staticRoutes, ...dateRoutes, ...matchRoutes];
}
