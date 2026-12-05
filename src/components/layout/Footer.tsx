import Link from "next/link";
import { PawPrint } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 bg-[#3D0F57] pb-24 text-white md:pb-10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2">
          <div className="flex items-center gap-2">
            <span className="bg-brand-orange-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <PawPrint className="h-5 w-5" />
            </span>
            <span className="font-display text-2xl font-extrabold tracking-tight">
              AX<span className="text-[#FFB800]">PET</span>
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm text-white/80">
            Conectando tutores, pets, empresas e serviços em um só lugar!
          </p>
        </div>

        <div>
          <h3 className="font-display text-base font-bold text-[#FFB800]">
            Plataforma
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li>
              <Link href="/servicos" className="hover:text-white">
                Serviços e Agendamentos
              </Link>
            </li>
            <li>
              <Link href="/loja" className="hover:text-white">
                E-commerce Pet
              </Link>
            </li>
            <li>
              <Link href="/feed" className="hover:text-white">
                Rede Social Pet
              </Link>
            </li>
            <li>
              <Link href="/cadastro" className="hover:text-white">
                Cadastrar Empresa ou Profissional
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-base font-bold text-[#FFB800]">
            Institucional
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li>
              <Link href="/termos" className="hover:text-white">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link href="/privacidade" className="hover:text-white">
                Política de Privacidade
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white">
                Área Administrativa
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-white/65 sm:flex-row">
          <p>© {new Date().getFullYear()} AXPET — Rede Social Pet. Todos os direitos reservados.</p>
          <p>Feito com carinho para tutores e pets</p>
        </div>
      </div>
    </footer>
  );
}
