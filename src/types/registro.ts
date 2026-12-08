export type OrigemFoto = 'camera' | 'galeria';

export type Registro = {
  id: string; 
  titulo: string;
  foto: string; 
  origem: OrigemFoto;
  criado_em: number; 
  latitude: number | null;
  longitude: number | null;
  precisao: number | null; 
  rumo: number | null; 
};
