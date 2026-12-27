import type { FormDataType, Method, UrlMethodPair, UseFormWithPrecognitionArguments } from '@inertiajs/core';
import type {
    InertiaForm as BaseForm,
    InertiaFormProps,
    InertiaPrecognitiveForm as BasePrecognitiveForm,
} from '@inertiajs/vue3';
import type { DirtyFieldsProps } from './dirty.js';

export type { DirtyFieldsProps } from './dirty.js';

interface AddedProps<TForm extends object> extends DirtyFieldsProps<TForm> {
    withPrecognition(...args: UseFormWithPrecognitionArguments): InertiaPrecognitiveForm<TForm>;
}

export type InertiaForm<TForm extends object> = AddedProps<TForm> & BaseForm<TForm>;
export type InertiaPrecognitiveForm<TForm extends object> = AddedProps<TForm> & BasePrecognitiveForm<TForm>;

type ReservedNames = keyof InertiaFormProps<any> | keyof DirtyFieldsProps<any>;

type FormData<T extends object> = FormDataType<T> & {
    [K in keyof T]: K extends ReservedNames ? ['Error: This field name is reserved by useForm:', K] : T[K];
};

export function useForm<TForm extends FormData<TForm>>(
    method: Method | (() => Method),
    url: string | (() => string),
    data: TForm | (() => TForm),
): InertiaPrecognitiveForm<TForm>;
export function useForm<TForm extends FormData<TForm>>(
    urlMethodPair: UrlMethodPair | (() => UrlMethodPair),
    data: TForm | (() => TForm),
): InertiaPrecognitiveForm<TForm>;
export function useForm<TForm extends FormData<TForm>>(
    rememberKey: string | null | undefined,
    data: TForm | (() => TForm),
): InertiaForm<TForm>;
export function useForm<TForm extends FormData<TForm>>(data: TForm | (() => TForm)): InertiaForm<TForm>;
export function useForm<TForm extends FormDataType<TForm>>(): InertiaForm<TForm>;
