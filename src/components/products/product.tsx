import React from "react";
import Card from "../ui/card";
import { ProductType } from "@/types/HomeData.type";
import { productHref } from "@/utils/product-href";

type Props = {
  product: ProductType;
  /** Picture frame classes, for a list that needs another shape. */
  className?: string;
  /** From `lg`: a box with the picture beside the name, and a button. */
  boxed?: boolean;
};

export default function Product({ product, className, boxed }: Props) {
  return (
    <Card
      id={String(product.id)}
      title={product.name}
      image={product.full_path.image}
      href={productHref(product)}
      price={product}
      className={className}
      boxed={boxed}
    />
  );
}
