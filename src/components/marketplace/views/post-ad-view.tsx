"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  Loader2,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/app-store";
import {
  useCategories,
  useCreateListing,
  useListing,
  useSuggestPrice,
  useUpdateListing,
} from "@/hooks/use-marketplace";
import { CategoryTreePicker } from "../category-tree-picker";
import {
  useT,
  useCategoryName,
  useCategoryOptions,
  useConditionLabel,
} from "@/hooks/use-i18n";
import { CURRENCIES, CURRENCY_SYMBOLS, formatPrice } from "@/lib/currency";
import { citiesOf, findCity, ACTIVE_CITIES, ACTIVE_COUNTRIES } from "@/lib/cities";
import { cityName, countryName } from "@/lib/place-names";
import { MAX_AD_IMAGES, fileToResizedDataUrl } from "@/lib/image";
import type { Condition, Currency, PriceType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const CONDITIONS: Condition[] = ["new", "like_new", "good", "used"];
const PRICE_TYPES: PriceType[] = ["fixed", "negotiable", "free", "swap"];

export function PostAdView() {
  const {
    userId,
    currency: preferredCurrency,
    location,
    locationCountry,
    language,
    navigate,
  } = useAppStore();
  const t = useT();
  const categoryName = useCategoryName();
  const conditionLabel = useConditionLabel();
  const { data: categories } = useCategories();
  const categoryOptions = useCategoryOptions(categories);

  const editId = useAppStore((s) => s.route.editListingId);
  const isEdit = Boolean(editId);

  const createListing = useCreateListing();
  const updateListing = useUpdateListing();
  const suggestPrice = useSuggestPrice();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [condition, setCondition] = useState<Condition>("good");
  const [priceType, setPriceType] = useState<PriceType>("fixed");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<Currency>(preferredCurrency);
  const [city, setCity] = useState(location ?? "");
  const [country, setCountry] = useState(locationCountry ?? "");
  const [delivery, setDelivery] = useState(false);
  const [aiHint, setAiHint] = useState<{ min: number; max: number; source: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /* In edit mode the listing is loaded first and its current values fill the
     form once. The ref guards against re-filling after the user has typed. */
  const { data: editData } = useListing(editId, userId ?? null);
  const editListing = editData?.listing;
  const filledRef = useRef(false);
  useEffect(() => {
    if (!isEdit || !editListing || filledRef.current) return;
    filledRef.current = true;
    setTitle(editListing.title);
    setDescription(editListing.description);
    setCategorySlug(editListing.category.path || editListing.category.slug);
    setCondition(editListing.condition);
    setPriceType(editListing.priceType);
    setPrice(String(editListing.price));
    setCurrency(editListing.currency);
    setCity(editListing.city);
    setCountry(editListing.country);
    setImages(editListing.images);
    setDelivery(editListing.delivery);
  }, [isEdit, editListing]);

  const noPrice = priceType === "free" || priceType === "swap";
  const selectedCategory = categoryOptions.find((o) => o.value === categorySlug)?.node;

  const onPickImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const room = MAX_AD_IMAGES - images.length;
      const picked = Array.from(files).slice(0, room);
      const dataUrls = await Promise.all(picked.map((f) => fileToResizedDataUrl(f)));
      setImages((prev) => [...prev, ...dataUrls]);
      if (files.length > room) {
        toast.info(t("postad.toast.onlyPhotos", { max: MAX_AD_IMAGES }));
      }
    } catch {
      toast.error(t("postad.toast.imageError"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  /* City and country are linked: the city list only ever shows the cities of
     the chosen country, and changing the country drops a city that does not
     belong to it. */
  const cityOptions = useMemo(() => citiesOf(country), [country]);

  const onCountryChange = (value: string) => {
    setCountry(value);
    if (city && !citiesOf(value).includes(city)) setCity("");
    const match = findCity(city);
    if (match && match.country === value) setCurrency(match.currency);
  };

  const onCityChange = (value: string) => {
    setCity(value);
    // Only an exact known city switches the country; free text is allowed
    // (a village that is not in the list) and keeps the chosen country.
    const match = findCity(value);
    if (match) {
      setCountry(match.country);
      setCurrency(match.currency);
    }
  };

  const suggest = async () => {
    if (!selectedCategory) return;
    try {
      const s = await suggestPrice.mutateAsync({
        title,
        categorySlug: selectedCategory.slug,
        categoryName: categoryName(selectedCategory.slug, selectedCategory.name, selectedCategory.names),
        condition,
        currency,
        description,
      });
      setPrice(String(s.suggested));
      setAiHint({ min: s.min, max: s.max, source: s.source });
    } catch {
      toast.error(t("postad.toast.aiUnavailable"));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      toast.error(t("postad.toast.profileLoading"));
      return;
    }
    if (title.trim().length < 3) return void toast.error(t("postad.toast.titleShort"));
    if (description.trim().length < 10) return void toast.error(t("postad.toast.descriptionShort"));
    if (!categorySlug) return void toast.error(t("postad.toast.categoryMissing"));
    if (!city.trim() || !country.trim()) return void toast.error(t("postad.toast.locationMissing"));
    if (!noPrice && (price === "" || Number(price) < 0)) return void toast.error(t("postad.toast.priceInvalid"));

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        price: noPrice ? 0 : Number(price),
        currency,
        priceType,
        condition,
        categorySlug,
        city: city.trim(),
        country: country.trim(),
        images,
        delivery,
      };
      if (isEdit && editId) {
        const res = await updateListing.mutateAsync({ id: editId, userId, patch: payload });
        toast.success(t("postad.toast.updated"));
        navigate({ view: "detail", listingId: res.listing.id });
      } else {
        const res = await createListing.mutateAsync({ userId, ...payload });
        toast.success(t("postad.toast.live"));
        navigate({ view: "detail", listingId: res.listing.id });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("postad.toast.publishError"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-4 sm:py-6">
      <div className="mb-5">
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
          {isEdit ? t("postad.editTitle") : t("postad.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isEdit
            ? t("postad.editSubtitle")
            : t("postad.subtitle", { cities: ACTIVE_CITIES.length })}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-5">
        {/* Photos */}
        <section className="rounded-xl border bg-card p-4 sm:p-5">
          <Label className="text-sm font-semibold">{t("postad.photos")}</Label>
          <p className="mb-3 text-xs text-muted-foreground">
            {t("postad.photosHint", { max: MAX_AD_IMAGES })}
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {images.map((img, i) => (
              <div key={i} className="group relative aspect-square overflow-hidden rounded-lg border bg-muted">
                <img src={img} alt={t("postad.photoAria", { n: i + 1 })} className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-background/90 shadow"
                  aria-label={t("postad.removePhotoAria", { n: i + 1 })}
                >
                  <X className="size-3.5" />
                </button>
                {i === 0 && (
                  <span className="absolute bottom-1 start-1 rounded bg-background/90 px-1 text-[9px] font-bold">
                    {t("postad.cover")}
                  </span>
                )}
              </div>
            ))}
            {images.length < MAX_AD_IMAGES && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="grid aspect-square place-items-center rounded-lg border-2 border-dashed text-muted-foreground transition hover:border-primary/50 hover:text-primary"
                aria-label={t("postad.addPhoto")}
              >
                {uploading ? (
                  <Loader2 className="size-6 animate-spin" />
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <ImagePlus className="size-6" />
                    <span className="text-[10px] font-medium">{t("postad.addPhoto")}</span>
                  </div>
                )}
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => onPickImages(e.target.files)}
          />
        </section>

        {/* Title & description */}
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="ad-title" className="text-sm font-semibold">
                {t("postad.titleLabel")}
              </Label>
              <span className="text-xs text-muted-foreground">{title.length}/100</span>
            </div>
            <Input
              id="ad-title"
              value={title}
              maxLength={100}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("postad.titlePlaceholder")}
              className="rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ad-description" className="text-sm font-semibold">
              {t("postad.descriptionLabel")}
            </Label>
            <Textarea
              id="ad-description"
              value={description}
              maxLength={5000}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("postad.descriptionPlaceholder")}
              rows={5}
              className="rounded-lg"
            />
          </div>
        </section>

        {/* Category & condition */}
        <section className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 sm:p-5">
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">{t("postad.category")}</Label>
            <CategoryTreePicker
              categories={categories}
              value={categorySlug}
              onSelect={setCategorySlug}
              placeholder={t("postad.chooseCategory")}
              emptyLabel={t("postad.chooseCategory")}
              expandLabel={t("tree.expand")}
              collapseLabel={t("tree.collapse")}
              hint={t("tree.hint")}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">{t("postad.condition")}</Label>
            <Select value={condition} onValueChange={(v) => setCondition(v as Condition)}>
              <SelectTrigger className="w-full rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONDITIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {conditionLabel(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        {/* Price */}
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">{t("postad.pricing")}</Label>
              <Select value={priceType} onValueChange={(v) => setPriceType(v as PriceType)}>
                <SelectTrigger className="w-full rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICE_TYPES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {t(`pricetype.${p}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!noPrice && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="ad-price" className="text-sm font-semibold">
                      {t("postad.price")}
                    </Label>
                    <button
                      type="button"
                      onClick={suggest}
                      disabled={title.trim().length < 3 || !selectedCategory || suggestPrice.isPending}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 transition hover:bg-violet-200",
                        (title.trim().length < 3 || !selectedCategory) && "cursor-not-allowed opacity-50",
                      )}
                    >
                      {suggestPrice.isPending ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Sparkles className="size-3" />
                      )}
                      {t("postad.aiPriceCheck")}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      id="ad-price"
                      type="number"
                      min={0}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="0"
                      className="rounded-lg"
                    />
                    <Select
                      value={currency}
                      onValueChange={(v) => setCurrency(v as Currency)}
                    >
                      <SelectTrigger className="w-24 rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c} {CURRENCY_SYMBOLS[c]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}
          </div>
          {aiHint && (
            <p className="flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
              <Sparkles className="size-3.5 shrink-0" />
              {t(aiHint.source === "ai" ? "postad.liveEstimate" : "postad.estimatedRange")}:{" "}
              {formatPrice(aiHint.min, currency)} - {formatPrice(aiHint.max, currency)}
            </p>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={delivery} onCheckedChange={(v) => setDelivery(v === true)} />
            {t("postad.shipping")}
          </label>
        </section>

        {/* Location */}
        <section className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 sm:p-5">
          <div className="space-y-1.5">
            <Label htmlFor="ad-city" className="text-sm font-semibold">
              {t("postad.city")}
            </Label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
              <Input
                id="ad-city"
                list="country-cities"
                value={city}
                onChange={(e) => onCityChange(e.target.value)}
                placeholder={country ? t("postad.cityPlaceholder") : t("postad.chooseCountryFirst")}
                disabled={!country}
                className="rounded-lg ps-9"
              />
              <datalist id="country-cities">
                {cityOptions.map((c) => (
                  <option key={`${country}-${c}`} value={c} />
                ))}
              </datalist>
            </div>
            {/* The cities of the chosen country, visible without opening a
                native suggestion list (which differs per browser and stays
                empty until you type). */}
            {country && cityOptions.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {cityOptions.map((c) => {
                  const active = city === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onCityChange(c)}
                      className={cn(
                        "press rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border bg-muted/40 text-muted-foreground hover:border-primary/30 hover:text-foreground",
                      )}
                    >
                      {cityName(c, language)}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold">{t("postad.country")}</Label>
            <Select value={country} onValueChange={onCountryChange}>
              <SelectTrigger className="w-full rounded-lg">
                <SelectValue placeholder={t("postad.chooseCountry")} />
              </SelectTrigger>
              <SelectContent>
                {ACTIVE_COUNTRIES.map((c) => (
                  <SelectItem key={c.name} value={c.name}>
                    {countryName(c.name, language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 pb-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              isEdit && editId
                ? navigate({ view: "detail", listingId: editId })
                : navigate({ view: "home" })
            }
            className="rounded-full"
          >
            {t("postad.cancel")}
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={submitting || createListing.isPending || updateListing.isPending}
            className="min-w-40 rounded-full font-semibold"
          >
            {submitting || createListing.isPending || updateListing.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" /> {t("postad.publishing")}
              </>
            ) : (
              <>
                <Camera className="size-4.5" />{" "}
                {isEdit ? t("postad.saveChanges") : t("postad.publish")}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
