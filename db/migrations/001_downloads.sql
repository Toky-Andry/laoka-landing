-- Un enregistrement par téléchargement lancé depuis la page /merci/.
create table if not exists downloads (
  id serial primary key,
  platform text not null,
  version text not null,
  created_at timestamptz not null default now()
);

create index if not exists downloads_created_at_idx on downloads (created_at desc);