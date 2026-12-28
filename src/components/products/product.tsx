import React from "react";
import Card from "../ui/card";
import { ProductType } from "@/types/HomeData.type";
import { productHref } from "@/utils/product-href";

type Props = {
  product: ProductType;
  /** Picture frame classes, for a list that needs another shape. */
  className?: string;
};

export default function Product({ product, className }: Props) {
  return (
    <Card
      id={String(product.id)}
      title={product.name}
      image={product.full_path.image}
      href={productHref(product)}
      price={product}
      className={className}
    />
  );
}
