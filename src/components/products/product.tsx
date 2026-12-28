import React from "react";
import Card from "../ui/card";
import { ProductType } from "@/types/HomeData.type";
import { productHref } from "@/utils/product-href";

type Props = {
  product: ProductType;
};

export default function Product({ product }: Props) {
  return (
    <Card
      id={String(product.id)}
      title={product.name}
      image={product.full_path.image}
      type="product"
      href={productHref(product)}
      price={product}
    />
  );
}
