import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { PaymentProvider } from '../../common/enums/payment-provider.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import { User } from '../../modules/auth/entities/user.entity';
import { BakerySettings } from '../../modules/bakery/entities/bakery-settings.entity';
import { Bakery } from '../../modules/bakery/entities/bakery.entity';
import { Category } from '../../modules/menu/entities/category.entity';
import { ProductVariant } from '../../modules/menu/entities/product-variant.entity';
import { Product } from '../../modules/menu/entities/product.entity';
import AppDataSource from '../data-source';

async function seed(): Promise<void> {
  await AppDataSource.initialize();

  const bakeryRepository = AppDataSource.getRepository(Bakery);
  const bakerySettingsRepository = AppDataSource.getRepository(BakerySettings);
  const userRepository = AppDataSource.getRepository(User);
  const categoryRepository = AppDataSource.getRepository(Category);
  const productRepository = AppDataSource.getRepository(Product);
  const variantRepository = AppDataSource.getRepository(ProductVariant);

  const existingBakery = await bakeryRepository.findOne({
    where: {
      slug: 'sweet-crumbs',
    },
  });

  if (existingBakery) {
    console.log('Seed data already exists for sweet-crumbs.');
    await AppDataSource.destroy();
    return;
  }

  const bakery = await bakeryRepository.save(
    bakeryRepository.create({
      name: 'Sweet Crumbs Bakery',
      slug: 'sweet-crumbs',
      email: 'owner@sweetcrumbs.test',
      phone: '+15551234567',
      address: '42 Main Street',
      city: 'Austin',
      state: 'Texas',
      country: 'USA',
      postalCode: '78701',
      logoUrl: 'https://cdn.example.com/sweet-crumbs/logo.png',
      bannerUrl: 'https://cdn.example.com/sweet-crumbs/banner.png',
      isActive: true,
    }),
  );

  await bakerySettingsRepository.save(
    bakerySettingsRepository.create({
      bakeryId: bakery.id,
      currency: 'USD',
      timezone: 'America/Chicago',
      orderPrefix: 'SWT',
      allowOnlineOrders: true,
      allowCashOnDelivery: true,
      defaultPaymentProvider: PaymentProvider.STRIPE,
      taxRate: 8.25,
    }),
  );

  const passwordHash = await bcrypt.hash('Bakery123', 12);

  await userRepository.save(
    userRepository.create({
      bakeryId: bakery.id,
      name: 'Avery Baker',
      email: 'owner@sweetcrumbs.test',
      passwordHash,
      role: UserRole.OWNER,
      isActive: true,
    }),
  );

  const cakes = await categoryRepository.save(
    categoryRepository.create({
      bakeryId: bakery.id,
      name: 'Cakes',
      description: 'Signature cakes for celebrations and custom orders.',
      isActive: true,
      sortOrder: 1,
    }),
  );

  const pastries = await categoryRepository.save(
    categoryRepository.create({
      bakeryId: bakery.id,
      name: 'Pastries',
      description: 'Fresh laminated pastries and morning favorites.',
      isActive: true,
      sortOrder: 2,
    }),
  );

  const chocolateCake = await productRepository.save(
    productRepository.create({
      bakeryId: bakery.id,
      categoryId: cakes.id,
      name: 'Chocolate Celebration Cake',
      slug: 'chocolate-celebration-cake',
      description:
        'Rich chocolate sponge layered with ganache and buttercream.',
      price: 38,
      compareAtPrice: 42,
      sku: 'CAKE-CHOC-001',
      isAvailable: true,
      isFeatured: true,
      imageUrl:
        'https://cdn.example.com/sweet-crumbs/products/chocolate-cake.png',
      preparationTimeMinutes: 45,
    }),
  );

  const croissant = await productRepository.save(
    productRepository.create({
      bakeryId: bakery.id,
      categoryId: pastries.id,
      name: 'Butter Croissant',
      slug: 'butter-croissant',
      description: 'Flaky all-butter croissant baked fresh every morning.',
      price: 4.5,
      compareAtPrice: null,
      sku: 'PASTRY-CROISSANT-001',
      isAvailable: true,
      isFeatured: true,
      imageUrl: 'https://cdn.example.com/sweet-crumbs/products/croissant.png',
      preparationTimeMinutes: 8,
    }),
  );

  await variantRepository.save([
    variantRepository.create({
      productId: chocolateCake.id,
      name: '6 inch',
      price: 38,
      sku: 'CAKE-CHOC-6',
      isDefault: true,
      stockQuantity: 15,
    }),
    variantRepository.create({
      productId: chocolateCake.id,
      name: '8 inch',
      price: 52,
      sku: 'CAKE-CHOC-8',
      isDefault: false,
      stockQuantity: 10,
    }),
    variantRepository.create({
      productId: croissant.id,
      name: 'Single',
      price: 4.5,
      sku: 'PASTRY-CROISSANT-S',
      isDefault: true,
      stockQuantity: 80,
    }),
    variantRepository.create({
      productId: croissant.id,
      name: 'Box of 6',
      price: 24,
      sku: 'PASTRY-CROISSANT-6',
      isDefault: false,
      stockQuantity: 20,
    }),
  ]);

  console.log('Seed data created for Sweet Crumbs Bakery.');
  await AppDataSource.destroy();
}

void seed();
