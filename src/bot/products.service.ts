import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductsService {
  private products = [
    {
      id: '1',
      name: 'Coca-Cola 1L',
      price: 8000,
      desc: 'Sovuq gazli ichimlik',
      img: 'https://winetime.com.ua/storage/dd39e2a96937cbdeffcec4046654699e.webp',
      category: 'drinks',
    },
    {
      id: '2',
      name: 'Burger',
      price: 18000,
      desc: 'Go‘shtli burger, pomidor va pishloq bilan',
      img: 'https://i.pinimg.com/564x/d8/d5/a1/d8d5a1e889c54665f5e96e6231e800f8.jpg',
      category: 'foods',
    },
    {
      id: '3',
      name: 'Lavash',
      price: 20000,
      desc: 'Mol go‘shti, sous, sabzavotlar bilan',
      img: 'https://cdn-kz3.foodpicasso.com/assets/49/04/5f/2a/49045f2a66d737c98563796644fdd406---jpg_1000x_103c0_convert.jpg',
      category: 'foods',
    },
    {
      id: '4',
      name: 'Napoleon torti',
      price: 12000,
      desc: 'Eng mashhur qatlamli shirinlik 🍰',
      img: 'https://safiabakery.uz/uploads/products/71301715169180.jpg',
      category: 'sweets',
    },
    {
      id: '5',
      name: 'Chizkeyk',
      price: 15000,
      desc: 'Yumshoq va shirin chizkeyk',
      img: 'https://cdn.apartmenttherapy.info/image/upload/f_auto,q_auto:eco,c_fill,g_auto,w_1500,ar_3:2/k%2FPhoto%2FRecipes%2F2024-01-chocolate-cake%2Fchocolate-cake-0632-edit-32',
      category: 'sweets',
    },
  ];

  findByCategory(category: string) {
    return this.products.filter((p) => p.category === category);
  }

  findById(id: string) {
    return this.products.find((p) => p.id === id);
  }
}
