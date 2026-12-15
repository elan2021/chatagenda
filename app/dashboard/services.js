import Image from "next/image";
import { listServices } from "../../lib/services";
import ServiceForm from "./service-form";
import styles from "./services.module.css";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default async function Services({ establishment }) {
  const services = await listServices(establishment.id);

  return (
    <section className={styles.services} aria-labelledby="services-title">
      <ServiceForm professional={establishment.owner_name} />
      <div className={styles.list} data-tour="services-list">
        <h2 id="services-title">Serviços cadastrados</h2>
        {services.length === 0 ? (
          <p className={styles.empty}>Nenhum serviço cadastrado por enquanto.</p>
        ) : (
          <ul className={styles.cards}>
            {services.map((service) => (
              <li key={service.id} className={styles.card}>
                <div className={styles.photo}>
                  <Image src={`/api/servicos/${service.id}/foto`} alt="" fill unoptimized />
                </div>
                <div className={styles.details}>
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <dl>
                    <div><dt>Duração</dt><dd>{service.duration_minutes} min</dd></div>
                    <div><dt>Preço</dt><dd>{currency.format(service.price_cents / 100)}</dd></div>
                    <div><dt>Profissional</dt><dd>{service.professional_name}</dd></div>
                  </dl>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
