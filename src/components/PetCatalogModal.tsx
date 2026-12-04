import { useState } from 'react';
import { Bone, ShoppingBag, X } from 'lucide-react';

interface PetCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  petName: string;
  onOrderProduct: (productName: string, price: number) => void;
}

const CATALOG_ITEMS = [
  {
    id: 'prod-1',
    nombre: 'Concentrado Super Premium Perro Adulto (15 kg)',
    precio: 145000,
    categoria: 'Concentrados',
    emoji: '🥣',
    descripcion: 'Nutrición balanceada con pollo y arroz, ideal para vitalidad y pelaje brillante.',
  },
  {
    id: 'prod-2',
    nombre: 'Concentrado Gato Adulto Control de Bolas de Pelo (8 kg)',
    precio: 98000,
    categoria: 'Concentrados',
    emoji: '🐱',
    descripcion: 'Fórmula especializada para salud urinaria y digestión óptima en felinos.',
  },
  {
    id: 'prod-3',
    nombre: 'Snacks Huesitos de Pollo y Arándanos (500g)',
    precio: 28000,
    categoria: 'Premios y Snacks',
    emoji: '🦴',
    descripcion: 'Galletas horneadas naturales para entrenamiento y premio diario sin conservantes.',
  },
  {
    id: 'prod-4',
    nombre: 'Shampoo Hipoalergénico con Aloe y Avena (500 ml)',
    precio: 36000,
    categoria: 'Higiene y Cuidado',
    emoji: '🧴',
    descripcion: 'Alivia pieles sensibles y deja el pelaje suave, limpio y con aroma duradero.',
  },
  {
    id: 'prod-5',
    nombre: 'Pipeta Antipulgas y Garrapatas (Perros 10-20 kg)',
    precio: 45000,
    categoria: 'Salud y Antiparasitarios',
    emoji: '🛡️',
    descripcion: 'Protección tópica de acción rápida por 30 días contra pulgas, garrapatas y piojos.',
  },
  {
    id: 'prod-6',
    nombre: 'Antiparasitario Interno Jarabe Cachorros (60 ml)',
    precio: 24000,
    categoria: 'Salud y Antiparasitarios',
    emoji: '💊',
    descripcion: 'Desparasitante de amplio espectro de fácil administración oral para prevenir parásitos.',
  },
];

export function PetCatalogModal({
  isOpen,
  onClose,
  petName,
  onOrderProduct,
}: PetCatalogModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');

  if (!isOpen) return null;

  const categories = [
    'Todos',
    'Concentrados',
    'Premios y Snacks',
    'Higiene y Cuidado',
    'Salud y Antiparasitarios',
  ];

  const filteredItems =
    selectedCategory === 'Todos'
      ? CATALOG_ITEMS
      : CATALOG_ITEMS.filter((item) => item.categoria === selectedCategory);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1319]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-modal-title"
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#111E27] rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] shadow-2xl flex flex-col overflow-hidden">
        {/* Encabezado */}
        <div className="px-6 py-4 border-b border-[#C8E6F7] dark:border-[#1F394A] flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3
              id="catalog-modal-title"
              className="text-lg sm:text-xl font-display font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2"
            >
              <ShoppingBag className="w-5 h-5 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
              <span>Catálogo Pet Shop KAHU · Para {petName}</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
              Pide concentrados, premios, juguetes o productos de aseo con entrega a domicilio en Av. Paralela #65-149.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar catálogo"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filtros de categoría */}
        <div className="px-6 pt-4 pb-2 flex flex-wrap gap-2 border-b border-[#E6F4FC] dark:border-[#1E3B4D] bg-[#F5FBFE]/50 dark:bg-[#0D1820]/50">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#1D82B8] text-white shadow-xs'
                  : 'border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] text-[#4B5E6B] dark:text-zinc-300 hover:bg-[#E1F3FD] dark:hover:bg-[#163142]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Lista de productos */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredItems.map((prod) => (
              <div
                key={prod.id}
                className="rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-[#F5FBFE] dark:bg-[#0D1820] p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-2xl" role="img" aria-hidden="true">
                      {prod.emoji}
                    </span>
                    <span className="text-xs font-bold font-mono text-[#1D82B8] dark:text-[#75C9F5] tabular-nums bg-white dark:bg-[#111E27] px-2.5 py-1 rounded-lg border border-[#C0E1F4] dark:border-[#234154]">
                      ${prod.precio.toLocaleString('es-CO')} COP
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display font-bold text-sm sm:text-base text-[#14181D] dark:text-zinc-50 leading-tight">
                      {prod.nombre}
                    </h4>
                    <p className="text-xs text-[#4B5E6B] dark:text-zinc-300 leading-relaxed">
                      {prod.descripcion}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onOrderProduct(prod.nombre, prod.precio);
                    onClose();
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Pedir para {petName}</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Pie del modal */}
        <div className="px-6 py-4 bg-[#F5FBFE] dark:bg-[#0D1820] border-t border-[#C8E6F7] dark:border-[#1F394A] flex items-center justify-between text-xs text-[#5A707E] dark:text-zinc-400">
          <span>🛵 Envío a domicilio disponible en Manizales</span>
          <span className="font-semibold text-[#14181D] dark:text-zinc-200">KAHU Pet Shop</span>
        </div>
      </div>
    </div>
  );
}
