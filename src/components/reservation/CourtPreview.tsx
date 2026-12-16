import Image from 'next/image';

type PhotoPreview = {
    src: string;
    alt: string;
    position: string;
    attribution?: { source: string; author: string; license: string; licenseUrl: string };
};

type Court = { id: string; name: string };

const previews: Record<'synthetic' | 'futsal' | 'basket', PhotoPreview> = {
    synthetic: {
        src: '/miravalle/cancha-detalle.webp',
        alt: 'Detalle del césped sintético y un balón en la cancha de Miravalle',
        position: 'object-[center_68%]',
    },
    futsal: {
        src: '/miravalle/cancha-futbol-sala.webp',
        alt: 'Cancha de fútbol sala de superficie azul en el recinto cubierto Philsports Arena',
        attribution: {
            source: 'https://commons.wikimedia.org/wiki/File:Philsports_arena_futsal_configuration.jpg',
            author: 'Hariboneagle927',
            license: 'CC0 1.0',
            licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        },
        position: 'object-center',
    },
    basket: {
        src: '/miravalle/cancha-baloncesto.webp',
        alt: 'Cancha de baloncesto del gimnasio de Gahr, con aro visible y piso de madera',
        attribution: {
            source: 'https://commons.wikimedia.org/wiki/File:Basketball_court_view.jpg',
            author: 'Aphaxia',
            license: 'CC BY-SA 4.0',
            licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        },
        position: 'object-center',
    },
};

function previewFor(court: Court) {
    const name = court.name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    if (court.id === 'basket' || /\b(basket|basquet(?:bol|ball)?|baloncesto)\b/.test(name)) return previews.basket;
    if (court.id === 'futsal' || /\b(futsal|futbol sala)\b/.test(name)) return previews.futsal;
    if (court.id === 'synthetic' || /\bsintetic[ao]\b/.test(name)) return previews.synthetic;
    return null;
}

export default function CourtPreview({ court, compact = false }: { court: Court; compact?: boolean }) {
    const preview = previewFor(court);
    if (!preview) return null;

    return (
        <span className="relative block aspect-video overflow-hidden rounded-md bg-secondary">
            <Image
                src={preview.src}
                alt={compact ? '' : preview.alt}
                fill
                sizes={compact ? '(min-width: 640px) 230px, 90vw' : '(min-width: 1280px) 385px, (min-width: 640px) 33vw, 90vw'}
                className={`object-cover ${preview.position}`}
            />
        </span>
    );
}

export function CourtPhotoCredits({ courts, galleryUrl }: { courts: Court[]; galleryUrl: string }) {
    const references = new Map(courts.flatMap(court => {
        const attribution = previewFor(court)?.attribution;
        return attribution ? [[attribution.source, { ...attribution, name: court.name }] as const] : [];
    }));
    const linkStyle = 'underline underline-offset-2 hover:text-foreground';

    return (
        <section id="creditos-fotos" aria-labelledby="titulo-creditos" className="space-y-2 text-note">
            <h2 id="titulo-creditos" className="font-semibold">Créditos de las fotos</h2>
            {references.size > 0 && <p>Las fotos de referencia muestran otros recintos, no las instalaciones del colegio.</p>}
            <ul className="space-y-1">
                <li>Fotos de Miravalle: <a className={linkStyle} href={galleryUrl}>galería oficial del colegio</a>.</li>
                {[...references.values()].map(({ name, author, source, license, licenseUrl }) => (
                    <li key={source}>
                        {name} (referencia): <a className={linkStyle} href={source}>{author}</a>
                        {' · '}<a className={linkStyle} href={licenseUrl}>{license}</a>{' · Recorte'}
                    </li>
                ))}
            </ul>
        </section>
    );
}
