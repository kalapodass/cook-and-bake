import { Recipe } from '../types';

interface RawCuisineRef {
	cuisineId: number;
	cuisineNameEn?: string;
	cuisineNameGr?: string;
	cuisineName?: string;
}

interface RawIngredientRef {
	ingredientId: number;
	ingredientDescEn?: string;
	ingredientDescGr?: string;
	ingredientDesc?: string;
}

interface RawMeasurementRef {
	measurementTypeId: number;
	measurementTypeDescEn?: string;
	measurementTypeDescGr?: string;
	measurementTypeDesc?: string;
}

interface RawRecipeIngredient {
	ingredient: RawIngredientRef;
	measurement: RawMeasurementRef;
	quantity: number;
	optional?: boolean;
}

interface RawRecipe extends Omit<Recipe, 'cuisines' | 'ingredients'> {
	cuisines: RawCuisineRef[];
	ingredients: RawRecipeIngredient[];
}

interface CuisineLookup {
	cuisineId: number;
	cuisineNameEn?: string;
	cuisineNameGr?: string;
	cuisineName?: string;
}

interface IngredientLookup {
	ingredientId?: number;
	id?: number;
	ingredientDescEn?: string;
	ingredientDescGr?: string;
	ingredientDesc?: string;
	name?: string;
}

interface MeasurementLookup {
	measurementTypeId: number;
	measurementTypeDescEn?: string;
	measurementTypeDescGr?: string;
	measurementTypeDesc?: string;
}

const getArrayData = <T>(data: unknown): T[] => {
	if (Array.isArray(data)) {
		return data as T[];
	}

	if (data && typeof data === 'object') {
		return [data as T];
	}

	return [];
};

const fetchJson = async <T>(path: string): Promise<T> => {
	const response = await fetch(path);

	if (!response.ok) {
		throw new Error(`Failed to fetch ${path}: ${response.status}`);
	}

	return response.json() as Promise<T>;
};

export const fetchRecipes = async (): Promise<Recipe[]> => {
	try {
		const [recipesData, cuisinesData, ingredientsData, measurementsData] =
			await Promise.all([
				fetchJson<unknown>('./data/recipes.json'),
				fetchJson<unknown>('./data/cuisines.json'),
				fetchJson<unknown>('./data/ingredients.json'),
				fetchJson<unknown>('./data/measurement-types.json'),
			]);

		const recipes = getArrayData<RawRecipe>(recipesData);
		const cuisines = getArrayData<CuisineLookup>(cuisinesData);
		const ingredients = getArrayData<IngredientLookup>(ingredientsData);
		const measurements = getArrayData<MeasurementLookup>(measurementsData);

		const cuisineById = new Map(
			cuisines.map((cuisine) => [
				cuisine.cuisineId,
				{
					cuisineNameEn: cuisine.cuisineNameEn || cuisine.cuisineName || '',
					cuisineNameGr:
						cuisine.cuisineNameGr ||
						cuisine.cuisineNameEn ||
						cuisine.cuisineName ||
						'',
				},
			])
		);

		const ingredientById = new Map(
			ingredients
				.filter((ingredient) =>
					Number.isFinite(ingredient.ingredientId ?? ingredient.id)
				)
				.map((ingredient) => {
					const ingredientId = Number(ingredient.ingredientId ?? ingredient.id);

					return [
						ingredientId,
						{
							ingredientDescEn:
								ingredient.ingredientDescEn ||
								ingredient.ingredientDesc ||
								ingredient.name ||
								'',
							ingredientDescGr:
								ingredient.ingredientDescGr ||
								ingredient.ingredientDescEn ||
								ingredient.ingredientDesc ||
								ingredient.name ||
								'',
						},
					];
				})
		);

		const measurementById = new Map(
			measurements.map((measurement) => [
				measurement.measurementTypeId,
				{
					measurementTypeDescEn:
						measurement.measurementTypeDescEn ||
						measurement.measurementTypeDesc ||
						'',
					measurementTypeDescGr:
						measurement.measurementTypeDescGr ||
						measurement.measurementTypeDescEn ||
						measurement.measurementTypeDesc ||
						'',
				},
			])
		);

		return recipes.map((recipe) => ({
			...recipe,
			cuisines: recipe.cuisines.map((cuisine) => {
				const lookup = cuisineById.get(cuisine.cuisineId);

				return {
					cuisineId: cuisine.cuisineId,
					cuisineNameEn:
						lookup?.cuisineNameEn ||
						cuisine.cuisineNameEn ||
						cuisine.cuisineName ||
						'',
					cuisineNameGr:
						lookup?.cuisineNameGr ||
						cuisine.cuisineNameGr ||
						cuisine.cuisineNameEn ||
						cuisine.cuisineName ||
						'',
				};
			}),
			ingredients: recipe.ingredients.map((ingredientItem) => {
				const ingredientId = ingredientItem.ingredient.ingredientId;
				const measurementTypeId = ingredientItem.measurement.measurementTypeId;
				const ingredientLookup = ingredientById.get(ingredientId);
				const measurementLookup = measurementById.get(measurementTypeId);

				return {
					...ingredientItem,
					optional: ingredientItem.optional ?? false,
					ingredient: {
						ingredientId,
						ingredientDescEn:
							ingredientLookup?.ingredientDescEn ||
							ingredientItem.ingredient.ingredientDescEn ||
							ingredientItem.ingredient.ingredientDesc ||
							'',
						ingredientDescGr:
							ingredientLookup?.ingredientDescGr ||
							ingredientItem.ingredient.ingredientDescGr ||
							ingredientItem.ingredient.ingredientDescEn ||
							ingredientItem.ingredient.ingredientDesc ||
							'',
					},
					measurement: {
						measurementTypeId,
						measurementTypeDescEn:
							measurementLookup?.measurementTypeDescEn ||
							ingredientItem.measurement.measurementTypeDescEn ||
							ingredientItem.measurement.measurementTypeDesc ||
							'',
						measurementTypeDescGr:
							measurementLookup?.measurementTypeDescGr ||
							ingredientItem.measurement.measurementTypeDescGr ||
							ingredientItem.measurement.measurementTypeDescEn ||
							ingredientItem.measurement.measurementTypeDesc ||
							'',
					},
				};
			}),
		}));
	} catch (error) {
		console.error('Error fetching recipes:', error);
		return [];
	}
};
