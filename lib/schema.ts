export const SCHEMA = `
create table if not exists categories (
  id serial primary key, slug text unique not null, name text not null,
  description text not null default '', sort int not null default 0
);
create table if not exists products (
  id serial primary key, slug text unique not null, name text not null,
  category_id int not null references categories(id),
  description text not null default '', material text not null default '',
  weight_g int not null check (weight_g > 0), image_url text,
  active boolean not null default true, featured boolean not null default false,
  supplier_url text, created_at timestamptz not null default now()
);
alter table products add column if not exists gallery text not null default '';
create table if not exists variants (
  id serial primary key, product_id int not null references products(id) on delete cascade,
  color text not null, color_hex text not null, size text not null,
  price int not null check (price > 0), compare_price int,
  stock int not null default 0 check (stock >= 0),
  buffer int not null default 1 check (buffer >= 0),
  image_url text, active boolean not null default true,
  unique (product_id, color, size)
);
create table if not exists orders (
  id serial primary key, code text unique not null, token text not null, status text not null,
  name text not null, phone text not null, email text not null,
  address text not null, district text not null, city text not null, province text not null, postal_code text not null,
  note text not null default '',
  courier_code text not null, courier_service text not null, courier_label text not null,
  shipping_cost int not null, subtotal int not null, total int not null, weight_g int not null,
  payment_provider text not null, payment_url text, payment_type text,
  waybill text, needs_check boolean not null default false,
  created_at timestamptz not null default now(), paid_at timestamptz, expires_at timestamptz not null
);
create index if not exists orders_status_idx on orders(status, created_at desc);
create table if not exists order_items (
  id serial primary key, order_id int not null references orders(id) on delete cascade,
  variant_id int not null references variants(id),
  product_name text not null, variant_label text not null,
  price int not null, qty int not null check (qty > 0)
);
create index if not exists order_items_variant_idx on order_items(variant_id);
create table if not exists order_events (
  id serial primary key, order_id int not null references orders(id) on delete cascade,
  status text not null, note text not null default '', created_at timestamptz not null default now()
);
`;
