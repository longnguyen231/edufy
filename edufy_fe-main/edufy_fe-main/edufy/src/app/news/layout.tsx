"use client";

import Header from "@/src/component/Header";
import Footer from "@/src/component/Footer";
import type { ReactNode } from "react";

const NewsLayout = ({ children }: { children: ReactNode }) => {
  return (
    <>
      <Header />
      <main className="bg-slate-50/40 dark:bg-slate-950">{children}</main>
      <Footer />
    </>
  );
};

export default NewsLayout;
