import { Link } from 'react-router-dom';

export default function MetricGrid({
    cards,
    columnsClass = 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6',
    cardClassName = ''
}) {
    const baseCardClass = 'shadow-inner rounded-lg p-4 min-h-32 flex flex-col items-center justify-center text-center gap-2';

    return (
        <div className={`grid ${columnsClass} gap-4`}>
            {cards.map((card) => {
                const className = [baseCardClass, cardClassName].filter(Boolean).join(' ');

                const content = (
                    <>
                        <span>{card.label}</span>
                        <strong>{card.value ?? 0}</strong>
                    </>
                );

                if (card.to) {
                    return (
                        <Link className={className} key={card.label} to={card.to}>
                            {content}
                        </Link>
                    );
                }

                return (
                    <div className={className} key={card.label}>
                        {content}
                    </div>
                );
            })}
        </div>
    );
}