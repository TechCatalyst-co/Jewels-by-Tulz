import {type ProductLabelFields, productLabels} from '~/lib/catalog/labels';

/**
 * Metal and diamond facts as plain text ("14K Solid Gold · Lab-Grown
 * Diamond"). Rendered as a list so screen readers announce each fact; the
 * separator is decorative.
 */
export function ProductLabels({
  product,
  variant = 'card',
}: {
  product: ProductLabelFields;
  variant?: 'card' | 'page';
}) {
  const labels = productLabels(product);
  if (!labels.length) return null;
  return (
    <ul className={`product-labels product-labels--${variant}`} aria-label="Materials">
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ul>
  );
}
