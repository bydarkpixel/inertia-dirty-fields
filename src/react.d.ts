import type {
    FormDataKeys,
    FormDataType,
    Method,
    UrlMethodPair,
    UseFormWithPrecognitionArguments,
} from '@inertiajs/core';
import type {
    InertiaFormProps as BaseForm,
    InertiaPrecognitiveFormProps as BasePrecognitiveForm,
} from '@inertiajs/react';
import type { DirtyFieldsProps } from './dirty.js';

export type { DirtyFieldsProps } from './dirty.js';

interface AddedProps<TForm extends Record<string, any>> extends DirtyFieldsProps<TForm> {
    withPrecognition: (...args: UseFormWithPrecognitionArguments) => InertiaPrecognitiveFormProps<TForm>;
    dontRemember: <K extends FormDataKeys<TForm>>(...fields: K[]) => InertiaFormProps<TForm>;
}

export type InertiaFormProps<TForm extends Record<string, any>> = AddedProps<TForm> & BaseForm<TForm>;
export type InertiaPrecognitiveFormProps<TForm extends Record<string, any>> = AddedProps<TForm> &
    BasePrecognitiveForm<TForm>;

export function useForm<TForm extends FormDataType<TForm>>(
    method: Method | (() => Method),
    url: string | (() => string),
    data: TForm | (() => TForm),
): InertiaPrecognitiveFormProps<TForm>;
export function useForm<TForm extends FormDataType<TForm>>(
    urlMethodPair: UrlMethodPair | (() => UrlMethodPair),
    data: TForm | (() => TForm),
): InertiaPrecognitiveFormProps<TForm>;
export function useForm<TForm extends FormDataType<TForm>>(
    rememberKey: string | null | undefined,
    data: TForm | (() => TForm),
): InertiaFormProps<TForm>;
export function useForm<TForm extends FormDataType<TForm>>(data: TForm | (() => TForm)): InertiaFormProps<TForm>;
export function useForm<TForm extends FormDataType<TForm>>(): InertiaFormProps<TForm>;
