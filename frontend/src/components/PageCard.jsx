export default function PageCard({
    title,
    description,
    status,
    action,
    error,
    children,
    className = ''
}) {
    return (
        <section className={['card stack', className].filter(Boolean).join(' ')}>
            <div className="section-heading">
                <div>
                    {title ? <h2>{title}</h2> : null}
                    {description ? <p className="helper">{description}</p> : null}
                </div>

                {action || (status ? <span className="status-pill">{status}</span> : null)}
            </div>

            {error ? <p className="error">{error}</p> : null}

            {children}
        </section>
    );
}