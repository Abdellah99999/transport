
"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@service/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

const cities = [
    "Agadir",
    "Al Hoceima",
    "Beni Mellal",
    "Berkane",
    "Casablanca",
    "El Jadida",
    "El Kelaa des Sraghna",
    "Errachidia",
    "Essaouira",
    "Fès",
    "Guelmim",
    "Kenitra",
    "Khemisset",
    "Khenifra",
    "Khouribga",
    "Larache",
    "Marrakech",
    "Meknès",
    "Mohammedia",
    "Nador",
    "Ouarzazate",
    "Oujda",
    "Rabat",
    "Safi",
    "Settat",
    "Tanger",
    "Taroudant",
    "Taza",
    "Tetouan",
    "Tiznit",
]

interface MoroccanCitySelectProps {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    className?: string
}

export function MoroccanCitySelect({
    value,
    onChange,
    placeholder = "Sélectionner une ville...",
    className,
}: MoroccanCitySelectProps) {
    const [open, setOpen] = React.useState(false)

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn("w-full justify-between", !value && "text-muted-foreground", className)}
                >
                    {value
                        ? cities.find((city) => city === value)
                        : placeholder}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0">
                <Command>
                    <CommandInput placeholder="Rechercher une ville..." />
                    <CommandList>
                        <CommandEmpty>Aucune ville trouvée.</CommandEmpty>
                        <CommandGroup>
                            {cities.map((city) => (
                                <CommandItem
                                    key={city}
                                    value={city}
                                    onSelect={(currentValue) => {
                                        onChange(currentValue)
                                        setOpen(false)
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === city ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {city}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}
